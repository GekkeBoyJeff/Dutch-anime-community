// Edge Function mail-sync: keeps "Berichten › Mail" and DAC's mailboxes on DirectAdmin in step, both ways. pg_cron
// calls it every minute (migration create_messages). Each run goes through the mailboxes one after the other, and per
// mailbox:
//   1. sends the answers written in it over SMTP (answers.ts);
//   2. asks the server what changed in its inbox, Archive and Sent since the last run, one STATUS per folder (folders.ts);
//   3. brings in what the server changed, when anything did: new mail, mail moved between folders, read and unread,
//      mail deleted, a conversation archived by moving its mail to Archive (serverChanges.ts), and stores what the
//      server said as the base for the next run;
//   4. brings onto the server what the dashboard changed: read and unread, archiving, and the conversations deleted with
//      "Verwijderen" or by the nightly clean-up, whose mail goes to the server's Trash (dashboardChanges.ts);
//   5. puts each sent answer in Sent, where its files become parts of that mail and leave the Storage bucket
//      mail-answer-files, and once a day moves mail older than two years the dashboard does not keep to Trash. Trash
//      empties itself on the server after 30 days.
// The database puts every mail in its conversation and tells whoever holds the mailbox (migration
// create_mailboxes_and_conversations). A file stays in the mailbox: mail-attachment fetches it when someone opens it.
//
// It needs a mail server with MOVE, UIDPLUS and CONDSTORE (Dovecot, as on DirectAdmin, has all three); a mailbox whose
// server lacks one answers error with the missing names in its message, and nothing in it changes. The folders it found
// are in mail_folders. A lease (mailboxes.syncing_until) keeps two runs from working on one mailbox at once, so an
// answer is never sent twice.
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
//   synced          done, with sent, failed, fetched, appended and swept
//   busy            skipped, because another run is still working on it
//   paused          skipped, because signing in failed less than 30 minutes ago
//   login_failed    signing in failed now; the mailbox is paused
//   error           its MAIL_PASSWORD_n is missing, the server lacks MOVE, UIDPLUS or CONDSTORE, or the database or the
//                   mail server refused something else
// The run as a whole is synced, or error when a mailbox had an error or the database refused; not_configured when
// MAIL_HOST or every MAIL_ADDRESS_n is missing (the local state), and nothing is sent or fetched.

import { withSupabase } from 'npm:@supabase/server@1.9.2';
import type { ImapFlow } from 'npm:imapflow@2.10.0';

import { isLoginFailure, isPaused, readMailAccounts, withMailServer } from '../_shared/mailServer.ts';
import type { MailAccount, MailSettings } from '../_shared/mailServer.ts';
import { copyAnswersToSent, moveSentAnswerFiles, sendWaitingAnswers } from './answers.ts';
import { pushDashboardChanges, sweepOldMail } from './dashboardChanges.ts';
import { findChangedFolders, loadFolders, saveFolderBase } from './folders.ts';
import type { Mailbox, SupabaseAdmin } from './folders.ts';
import { bringInServerChanges } from './serverChanges.ts';

// What happened to one mailbox in this run.
type MailboxResult = {
	address: string;
	status: 'synced' | 'busy' | 'paused' | 'login_failed' | 'error';
	sent?: number;
	failed?: number;
	fetched?: number;
	appended?: number;
	swept?: number;
	message?: string;
};

// How long a mailbox is skipped after signing in failed.
const PAUSE_AFTER_FAILED_LOGIN_MS = 30 * 60 * 1000;

// How long a run may hold a mailbox: longer than an Edge Function may run at all (400 seconds), so a run that stopped
// halfway frees it by itself and a live one never loses it.
const LEASE_MS = 10 * 60 * 1000;

// The extensions mail-sync relies on: MOVE moves a mail at once (without it a move is a copy and a delete), UIDPLUS
// gives a moved or appended mail's new UID. CONDSTORE, which lists only the mails whose flags changed, is checked
// beside them, because QRESYNC includes it.
const REQUIRED_EXTENSIONS = ['MOVE', 'UIDPLUS'];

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
		.select('id, address, paused_until, old_mail_swept_on')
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

// Claims the mailbox for this run with one update, which only succeeds while no other run holds it.
const claimMailbox = async (admin: SupabaseAdmin, mailboxId: number): Promise<boolean> => {
	const now = new Date();
	const { data, error } = await admin
		.from('mailboxes')
		.update({ syncing_until: new Date(now.getTime() + LEASE_MS).toISOString() })
		.eq('id', mailboxId)
		.or(`syncing_until.is.null,syncing_until.lt."${now.toISOString()}"`)
		.select('id');

	if (error) {
		throw error;
	}

	return data.length > 0;
};

const checkExtensions = (client: ImapFlow) => {
	const missing = REQUIRED_EXTENSIONS.filter((name) => !client.capabilities.has(name));

	if (!client.capabilities.has('CONDSTORE') && !client.capabilities.has('QRESYNC')) {
		missing.push('CONDSTORE');
	}

	if (missing.length > 0) {
		throw new Error(`The mail server does not offer ${missing.join(', ')}, which mail-sync needs`);
	}
};

// Steps 2 to 5 for one mailbox, in one IMAP session. What the server said at the start is stored as soon as everything
// it brought is in, before anything is pushed: a run that stops while bringing in repeats that part next time, and one
// that stops later does not.
const syncWithServer = (admin: SupabaseAdmin, mailbox: Mailbox, settings: MailSettings) => withMailServer(settings, async (client) => {
	checkExtensions(client);

	const folders = await loadFolders(admin, client, mailbox.id);
	const changed = await findChangedFolders(admin, client, folders);
	const { fetched, readUpTo } = await bringInServerChanges(admin, client, mailbox, folders, changed, settings.host);

	await saveFolderBase(admin, folders, changed, readUpTo);
	await pushDashboardChanges(admin, client, mailbox.id, folders);

	const appended = await copyAnswersToSent(admin, client, mailbox.id, folders.sent, settings.user);

	await moveSentAnswerFiles(admin, mailbox.id, settings.user);
	const swept = await sweepOldMail(admin, client, mailbox, folders);

	return {
		fetched,
		appended,
		swept,
	};
});

// Syncs one mailbox, unless it is paused or another run holds it. A refused sign-in pauses it; a later run that signs
// in clears the pause and the error. The lease is let go of at the end, also after an error.
const syncMailbox = async (admin: SupabaseAdmin, mailbox: Mailbox, settings: MailSettings): Promise<MailboxResult> => {
	if (isPaused(mailbox)) {
		return {
			address: mailbox.address,
			status: 'paused',
		};
	}

	if (!(await claimMailbox(admin, mailbox.id))) {
		return {
			address: mailbox.address,
			status: 'busy',
		};
	}

	try {
		const { sent, failed } = await sendWaitingAnswers(admin, mailbox.id, settings);
		const counts = await syncWithServer(admin, mailbox, settings);

		await updateMailbox(admin, mailbox.id, {
			paused_until: null,
			last_error: null,
			last_synced_at: new Date().toISOString(),
			syncing_until: null,
		});

		return {
			address: mailbox.address,
			status: 'synced',
			sent,
			failed,
			...counts,
		};
	} catch (syncError) {
		const message = String(syncError).slice(0, 1000);

		if (!isLoginFailure(syncError)) {
			await updateMailbox(admin, mailbox.id, { syncing_until: null });

			return {
				address: mailbox.address,
				status: 'error',
				message,
			};
		}

		await updateMailbox(admin, mailbox.id, {
			paused_until: new Date(Date.now() + PAUSE_AFTER_FAILED_LOGIN_MS).toISOString(),
			last_error: message,
			syncing_until: null,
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
