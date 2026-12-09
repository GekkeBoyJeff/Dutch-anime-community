// Edge Function mail-sync: keeps "Berichten › Mail" in step with DAC's mailboxes on DirectAdmin. pg_cron calls it
// every minute (migration create_messages). Each run goes through the mailboxes one after the other: it sends the
// answers written in that mailbox (mail_messages with direction 'out' and no sent_at) over SMTP, then fetches the mail
// that arrived in its inbox since the last run over IMAP and stores it, with a row per file that came with it. The
// database puts every mail in its conversation and tells whoever holds the mailbox (migration
// create_mailboxes_and_conversations). A file itself stays in the mailbox: the Edge Function mail-attachment fetches it
// when someone opens it, by the mail's IMAP number and the file's part.
//
// The mailbox stays the source: fetching only copies, it never deletes or moves mail on the server. Which mail is new
// comes from the mailbox's last_uid; the Message-ID, unique per mailbox, stops a mail being stored twice.
//
// When signing in fails, that mailbox is skipped for 30 minutes (paused_until, with the server's answer in last_error)
// and the run goes on with the next one: a wrong password then fails twice an hour instead of sixty times, which keeps
// DirectAdmin from blocking the address for too many failed logins.
//
// Its secrets, set only on the hosted project: MAIL_HOST (the DirectAdmin mail server) and per mailbox a numbered
// pair, MAIL_ADDRESS_1 with MAIL_PASSWORD_1, MAIL_ADDRESS_2 with MAIL_PASSWORD_2 and so on, so one password changes
// without touching the others. mail-sync adds a row in mailboxes for every address. IMAP on port 993 and SMTP on port
// 465, both with TLS from the start: Supabase Edge Functions may not connect out on ports 25 and 587.
//
// Answers, as JSON { status, mailboxes }, with per mailbox its address and what happened to it:
//   synced          done, with sent, failed and fetched
//   paused          skipped, because signing in failed less than 30 minutes ago
//   login_failed    signing in failed now; the mailbox is paused
//   error           its MAIL_PASSWORD_n is missing, or the database or the mail server refused something else
// The run as a whole is synced, or error when a mailbox had an error or the database refused; not_configured when
// MAIL_HOST or every MAIL_ADDRESS_n is missing (the local state), and nothing is sent or fetched.

import type { Buffer } from 'node:buffer';

import { withSupabase } from 'npm:@supabase/server@1.9.2';
import type { SupabaseContext } from 'npm:@supabase/server@1.9.2';
import { simpleParser } from 'npm:mailparser@3.14.1';
import nodemailer from 'npm:nodemailer@10.3.1';

import { isLoginFailure, isPaused, readMailAccounts, withReadOnlyInbox } from '../_shared/mailServer.ts';
import type { MailAccount, MailSettings } from '../_shared/mailServer.ts';

// The client with the secret key, which the helpers below get from the handler.
type SupabaseAdmin = SupabaseContext['supabaseAdmin'];

// A row of mailboxes, as far as mail-sync needs it.
type Mailbox = {
	id: number;
	address: string;
	last_uid: number | null;
	paused_until: string | null;
};

type WaitingAnswer = {
	id: number;
	to_address: string;
	subject: string;
	body: string;
	in_reply_to: string | null;
	reference_ids: string[];
};

// What happened to one mailbox in this run.
type MailboxResult = {
	address: string;
	status: 'synced' | 'paused' | 'login_failed' | 'error';
	sent?: number;
	failed?: number;
	fetched?: number;
	message?: string;
};

// How many answers and new mails one run handles per mailbox; the rest follows a minute later.
const BATCH_SIZE = 25;

// How long a mailbox is skipped after signing in failed.
const PAUSE_AFTER_FAILED_LOGIN_MS = 30 * 60 * 1000;

// The longest texts the table takes (its check constraints), and how many Message-IDs of a References header are kept:
// the newest ones, which name the mails closest to this one.
const MAX_BODY_LENGTH = 200000;
const MAX_SUBJECT_LENGTH = 1000;
const MAX_NAME_LENGTH = 200;
const MAX_HEADER_LENGTH = 1000;
const MAX_REFERENCES = 50;

const errorResponse = (message: string): Response => Response.json({ status: 'error', message }, { status: 500 });

// Adds a row for every address of the secret that has none yet, then loads the rows of all of them.
const loadMailboxes = async (admin: SupabaseAdmin, accounts: MailAccount[]): Promise<Mailbox[]> => {
	const addresses = accounts.map((account) => account.address);
	const { error: addError } = await admin
		.from('mailboxes')
		.upsert(addresses.map((address) => ({ address })), {
			onConflict: 'address',
			ignoreDuplicates: true,
		});

	if (addError) {
		throw addError;
	}

	const { data, error } = await admin
		.from('mailboxes')
		.select('id, address, last_uid, paused_until')
		.in('address', addresses)
		.returns<Mailbox[]>();

	if (error) {
		throw error;
	}

	return data;
};

const updateMailbox = async (admin: SupabaseAdmin, mailboxId: number, change: Record<string, unknown>) => {
	const { error } = await admin.from('mailboxes').update(change).eq('id', mailboxId);

	if (error) {
		throw error;
	}
};

// Sends the waiting answers of one mailbox. One that SMTP refuses gets its error in send_error and is not tried again,
// so the dashboard can show that it did not go out.
const sendWaitingAnswers = async (admin: SupabaseAdmin, mailbox: Mailbox, settings: MailSettings) => {
	const { data, error } = await admin
		.from('mail_messages')
		.select('id, to_address, subject, body, in_reply_to, reference_ids')
		.eq('mailbox_id', mailbox.id)
		.eq('direction', 'out')
		.is('sent_at', null)
		.is('send_error', null)
		.order('created_at')
		.limit(BATCH_SIZE)
		.returns<WaitingAnswer[]>();

	if (error) {
		throw error;
	}

	if (data.length === 0) {
		return {
			sent: 0,
			failed: 0,
		};
	}

	const transport = nodemailer.createTransport({
		host: settings.host,
		port: 465,
		secure: true,
		auth: {
			user: settings.user,
			pass: settings.password,
		},
	});
	let sent = 0;
	let failed = 0;

	try {
		// Signs in before the first answer: a refused sign-in pauses the mailbox and leaves its answers waiting, instead
		// of marking each of them as not sent.
		await transport.verify();

		for (const answer of data) {
			try {
				const info = await transport.sendMail({
					from: `Dutch Anime Community <${settings.user}>`,
					to: answer.to_address,
					subject: answer.subject,
					text: answer.body,
					inReplyTo: answer.in_reply_to ?? undefined,
					references: answer.reference_ids.length > 0 ? answer.reference_ids : undefined,
				});
				const { error: updateError } = await admin
					.from('mail_messages')
					.update({
						sent_at: new Date().toISOString(),
						message_id: info.messageId,
					})
					.eq('id', answer.id);

				if (updateError) {
					throw updateError;
				}

				sent += 1;
			} catch (sendError) {
				failed += 1;
				await admin
					.from('mail_messages')
					.update({ send_error: String(sendError).slice(0, 1000) })
					.eq('id', answer.id);
			}
		}
	} finally {
		transport.close();
	}

	return {
		sent,
		failed,
	};
};

// Stores one mail from the inbox of a mailbox, then a row for each file that came with it.
// The source is the Buffer ImapFlow gives, the type simpleParser reads.
const storeMail = async (admin: SupabaseAdmin, mailbox: Mailbox, uid: number, source: Buffer, host: string) => {
	const parsed = await simpleParser(source);
	const sender = parsed.from?.value[0];
	const references = typeof parsed.references === 'string' ? [parsed.references] : parsed.references ?? [];
	const keptReferences = references.filter((reference) => reference.length <= MAX_HEADER_LENGTH);
	const { data: stored, error } = await admin
		.from('mail_messages')
		.upsert({
			direction: 'in',
			mailbox_id: mailbox.id,
			// A mail without a Message-ID gets one from its IMAP number, so it is still stored once.
			message_id: parsed.messageId ?? `<imap-${uid}@${host}>`,
			imap_uid: uid,
			from_address: sender?.address ?? 'onbekend@onbekend',
			from_name: sender?.name ? sender.name.slice(0, MAX_NAME_LENGTH) : null,
			to_address: mailbox.address,
			subject: (parsed.subject ?? '').slice(0, MAX_SUBJECT_LENGTH),
			body: (parsed.text ?? '').slice(0, MAX_BODY_LENGTH),
			sent_or_received_at: (parsed.date ?? new Date()).toISOString(),
			// The database finds the conversation of the mail from these two.
			in_reply_to: parsed.inReplyTo && parsed.inReplyTo.length <= MAX_HEADER_LENGTH ? parsed.inReplyTo : null,
			reference_ids: keptReferences.slice(-MAX_REFERENCES),
		}, {
			onConflict: 'mailbox_id,message_id',
			ignoreDuplicates: true,
		})
		.select('id')
		.maybeSingle();

	if (error) {
		throw error;
	}

	// Already stored before: its attachments are there too.
	if (!stored) {
		return;
	}

	// A picture shown inside the text of the mail is not a file of its own.
	const files = parsed.attachments.filter((attachment) => attachment.contentDisposition !== 'inline');

	if (files.length === 0) {
		return;
	}

	const { error: rowError } = await admin.from('mail_attachments').insert(files.map((attachment, index) => ({
		mail_message_id: stored.id,
		file_name: (attachment.filename ?? `bijlage-${index + 1}`).slice(0, 300),
		content_type: attachment.contentType.slice(0, 200),
		size_bytes: attachment.size,
		// A mail that is not multipart is one part, which IMAP numbers 1.
		part: attachment.partId ?? '1',
	})));

	if (rowError) {
		throw rowError;
	}
};

// Fetches the mail above the mailbox's last_uid, and moves last_uid up after each one. Only reads: nothing on the
// server changes.
const fetchNewMail = (admin: SupabaseAdmin, mailbox: Mailbox, settings: MailSettings): Promise<number> => withReadOnlyInbox(settings, async (client) => {
	// A new mailbox starts at the newest mail in its inbox: it brings in no old mail, and so no notification for every
	// mail it ever got. client.mailbox is the inbox withReadOnlyInbox opened.
	if (mailbox.last_uid === null) {
		if (!client.mailbox) {
			throw new Error('The inbox did not open');
		}

		await updateMailbox(admin, mailbox.id, { last_uid: client.mailbox.uidNext - 1 });

		return 0;
	}

	const lastUid = mailbox.last_uid;
	let fetched = 0;

	// "N:*" also returns the newest mail when nothing is above N, so the uid is checked again below.
	for await (const message of client.fetch(`${lastUid + 1}:*`, { uid: true, source: true }, { uid: true })) {
		if (message.uid <= lastUid || !message.source || fetched >= BATCH_SIZE) {
			continue;
		}

		await storeMail(admin, mailbox, message.uid, message.source, settings.host);
		await updateMailbox(admin, mailbox.id, { last_uid: message.uid });
		fetched += 1;
	}

	return fetched;
});

// Sends and fetches for one mailbox, unless it is paused. A refused sign-in pauses it; a later run that signs in
// clears the pause and the error.
const syncMailbox = async (admin: SupabaseAdmin, mailbox: Mailbox, settings: MailSettings): Promise<MailboxResult> => {
	if (isPaused(mailbox)) {
		return {
			address: mailbox.address,
			status: 'paused',
		};
	}

	try {
		const { sent, failed } = await sendWaitingAnswers(admin, mailbox, settings);
		const fetched = await fetchNewMail(admin, mailbox, settings);

		await updateMailbox(admin, mailbox.id, {
			paused_until: null,
			last_error: null,
			last_synced_at: new Date().toISOString(),
		});

		return {
			address: mailbox.address,
			status: 'synced',
			sent,
			failed,
			fetched,
		};
	} catch (syncError) {
		const message = String(syncError).slice(0, 1000);

		if (!isLoginFailure(syncError)) {
			return {
				address: mailbox.address,
				status: 'error',
				message,
			};
		}

		await updateMailbox(admin, mailbox.id, {
			paused_until: new Date(Date.now() + PAUSE_AFTER_FAILED_LOGIN_MS).toISOString(),
			last_error: message,
		});

		return {
			address: mailbox.address,
			status: 'login_failed',
			message,
		};
	}
};

export default {
	// auth: 'secret': only a caller with the project's secret key gets in. That is the pg_cron job, which reads the
	// key from Vault; the browser never has it.
	fetch: withSupabase({ auth: 'secret' }, async (_req, ctx) => {
		const host = Deno.env.get('MAIL_HOST');
		const accounts = readMailAccounts();

		if (!host || accounts.length === 0) {
			return Response.json({ status: 'not_configured' });
		}

		try {
			const mailboxes = await loadMailboxes(ctx.supabaseAdmin, accounts);
			const results: MailboxResult[] = [];

			// One after the other, so the mail server never sees more than one sign-in from this function at a time.
			for (const account of accounts) {
				const mailbox = mailboxes.find((row) => row.address === account.address);

				if (!mailbox) {
					throw new Error(`No row in mailboxes for ${account.address}`);
				}

				// Without its password the mailbox is not signed in to at all: a sign-in without one would count as a
				// failed login at the mail server.
				if (!account.password) {
					results.push({
						address: account.address,
						status: 'error',
						message: `MAIL_PASSWORD_${account.number} is missing`,
					});
					continue;
				}

				results.push(await syncMailbox(ctx.supabaseAdmin, mailbox, {
					host,
					user: account.address,
					password: account.password,
				}));
			}

			const hasError = results.some((result) => result.status === 'error');

			return Response.json({
				status: hasError ? 'error' : 'synced',
				mailboxes: results,
			}, { status: hasError ? 500 : 200 });
		} catch (syncError) {
			return errorResponse(String(syncError));
		}
	}),
};
