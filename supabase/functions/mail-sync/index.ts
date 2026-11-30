// Edge Function mail-sync: keeps Berichten › Mail in step with the mailbox contact@dutchanimecommunity.nl on
// DirectAdmin. pg_cron calls it every minute (migration create_messages). Each run it first sends the answers the
// Oyabun wrote (mail_messages with direction 'out' and no sent_at) over SMTP, then fetches the mail that arrived in the
// inbox since the last run over IMAP and stores it with its attachments (bucket mail).
//
// The mailbox stays the source: fetching only copies, it never deletes or moves mail on the server. Which mail is new
// comes from the highest IMAP number (imap_uid) already stored; the unique Message-ID stops a mail being stored twice.
//
// Its secrets, set only on the hosted project: MAIL_HOST (the DirectAdmin mail server), MAIL_USER
// (contact@dutchanimecommunity.nl) and MAIL_PASSWORD. IMAP on port 993 and SMTP on port 465, both with TLS from the
// start: Supabase Edge Functions may not connect out on ports 25 and 587.
//
// Answers, as JSON { status }:
//   synced          done (also gives sent, failed and fetched)
//   not_configured  the secrets are missing (the local state); nothing sent or fetched
//   error           the database or the mail server refused

import { withSupabase } from 'npm:@supabase/server@1.9.2';
import type { SupabaseContext } from 'npm:@supabase/server@1.9.2';
import { ImapFlow } from 'npm:imapflow@2.10.0';
import { simpleParser } from 'npm:mailparser@3.14.1';
import nodemailer from 'npm:nodemailer@10.3.1';

// The client with the secret key, which the helpers below get from the handler.
type SupabaseAdmin = SupabaseContext['supabaseAdmin'];

type MailSettings = {
	host: string;
	user: string;
	password: string;
};

type WaitingAnswer = {
	id: number;
	to_address: string;
	subject: string;
	body: string;
	in_reply_to: string | null;
};

// How many answers and new mails one run handles; the rest follows a minute later.
const BATCH_SIZE = 25;

// The bucket allows files up to 10 MB; a bigger attachment stays only in the mailbox.
const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;

// The longest texts the table takes (its check constraints).
const MAX_BODY_LENGTH = 200000;
const MAX_SUBJECT_LENGTH = 1000;
const MAX_NAME_LENGTH = 200;

const errorResponse = (message: string): Response => Response.json({ status: 'error', message }, { status: 500 });

// A file name that is safe as a Storage path: letters, digits, dot, dash and underscore.
const safeFileName = (name: string): string => name.replace(/[^a-zA-Z0-9._-]+/g, '-').slice(0, 200) || 'bijlage';

// Sends the waiting answers. One that SMTP refuses gets its error in send_error and is not tried again, so the
// dashboard can show that it did not go out.
const sendWaitingAnswers = async (admin: SupabaseAdmin, settings: MailSettings) => {
	const { data, error } = await admin
		.from('mail_messages')
		.select('id, to_address, subject, body, in_reply_to')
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
		return { sent: 0, failed: 0 };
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

	for (const answer of data) {
		try {
			const info = await transport.sendMail({
				from: `Dutch Anime Community <${settings.user}>`,
				to: answer.to_address,
				subject: answer.subject,
				text: answer.body,
				inReplyTo: answer.in_reply_to ?? undefined,
				references: answer.in_reply_to ?? undefined,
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

	transport.close();

	return { sent, failed };
};

// Stores one mail from the inbox, then its attachments under <mail id>/ in the bucket mail.
const storeMail = async (admin: SupabaseAdmin, uid: number, source: Uint8Array, settings: MailSettings) => {
	const parsed = await simpleParser(source);
	const sender = parsed.from?.value[0];
	const { data: stored, error } = await admin
		.from('mail_messages')
		.upsert({
			direction: 'in',
			// A mail without a Message-ID gets one from its IMAP number, so it is still stored once.
			message_id: parsed.messageId ?? `<imap-${uid}@${settings.host}>`,
			imap_uid: uid,
			from_address: sender?.address ?? 'onbekend@onbekend',
			from_name: sender?.name ? sender.name.slice(0, MAX_NAME_LENGTH) : null,
			to_address: settings.user,
			subject: (parsed.subject ?? '').slice(0, MAX_SUBJECT_LENGTH),
			body: (parsed.text ?? '').slice(0, MAX_BODY_LENGTH),
			sent_or_received_at: (parsed.date ?? new Date()).toISOString(),
		}, {
			onConflict: 'message_id',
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

	for (const [index, attachment] of parsed.attachments.entries()) {
		if (attachment.size > MAX_ATTACHMENT_BYTES || attachment.contentDisposition === 'inline') {
			continue;
		}

		const fileName = attachment.filename ?? `bijlage-${index + 1}`;
		const path = `${stored.id}/${index + 1}-${safeFileName(fileName)}`;
		const { error: uploadError } = await admin.storage
			.from('mail')
			.upload(path, attachment.content, { contentType: attachment.contentType });

		if (uploadError) {
			throw uploadError;
		}

		const { error: rowError } = await admin.from('mail_attachments').insert({
			mail_message_id: stored.id,
			file_name: fileName.slice(0, 300),
			content_type: attachment.contentType.slice(0, 200),
			size_bytes: attachment.size,
			storage_path: path,
		});

		if (rowError) {
			throw rowError;
		}
	}
};

// Fetches the mail above the highest IMAP number already stored. Only reads: nothing on the server changes.
const fetchNewMail = async (admin: SupabaseAdmin, settings: MailSettings): Promise<number> => {
	const { data: newest, error } = await admin
		.from('mail_messages')
		.select('imap_uid')
		.not('imap_uid', 'is', null)
		.order('imap_uid', { ascending: false })
		.limit(1)
		.maybeSingle();

	if (error) {
		throw error;
	}

	const lastUid = newest?.imap_uid ?? 0;
	const client = new ImapFlow({
		host: settings.host,
		port: 993,
		secure: true,
		auth: {
			user: settings.user,
			pass: settings.password,
		},
		logger: false,
	});
	let fetched = 0;

	await client.connect();
	const lock = await client.getMailboxLock('INBOX', { readOnly: true });

	try {
		// "N:*" also returns the newest mail when nothing is above N, so the uid is checked again below.
		for await (const message of client.fetch(`${lastUid + 1}:*`, { uid: true, source: true }, { uid: true })) {
			if (message.uid <= lastUid || !message.source || fetched >= BATCH_SIZE) {
				continue;
			}

			await storeMail(admin, message.uid, message.source, settings);
			fetched += 1;
		}
	} finally {
		lock.release();
		await client.logout();
	}

	return fetched;
};

export default {
	// auth: 'secret': only a caller with the project's secret key gets in. That is the pg_cron job, which reads the
	// key from Vault; the browser never has it.
	fetch: withSupabase({ auth: 'secret' }, async (_req, ctx) => {
		const host = Deno.env.get('MAIL_HOST');
		const user = Deno.env.get('MAIL_USER');
		const password = Deno.env.get('MAIL_PASSWORD');

		if (!host || !user || !password) {
			return Response.json({ status: 'not_configured' });
		}

		const settings = { host, user, password };

		try {
			const { sent, failed } = await sendWaitingAnswers(ctx.supabaseAdmin, settings);
			const fetched = await fetchNewMail(ctx.supabaseAdmin, settings);

			return Response.json({ status: 'synced', sent, failed, fetched });
		} catch (syncError) {
			return errorResponse(String(syncError));
		}
	}),
};
