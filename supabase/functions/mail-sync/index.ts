// Edge Function mail-sync: keeps "Berichten › Mail" and DAC's mailboxes on DirectAdmin in step, both ways. pg_cron
// calls it every minute (migration create_messages), and the database calls it at once when an answer waits to go out
// (migration gather_mail_sync_work). A run asks the database once for everything that waits (start_mail_sync, which
// also claims the mailboxes) and reports once how it went (finish_mail_sync): every request to the database is logged
// by the project's API gateway, so a minute in which nothing changed costs two. It goes through the mailboxes one after
// the other, and per mailbox:
//   1. sends the answers written in it over SMTP, always from the mailbox's own address (answers.ts);
//   2. asks the server what changed in its inbox, Archive and Sent since the last run, one STATUS per folder (folders.ts);
//   3. brings in what the server changed, when anything did: new mail, mail moved between folders, read and unread,
//      mail deleted, a conversation archived by moving its mail to Archive (serverChanges.ts), and stores what the
//      server said as the base for the next run;
//   4. brings onto the server what the dashboard changed: read and unread, archiving, and the conversations deleted with
//      "Verwijderen" or by the nightly clean-up, whose mail goes to the server's Trash (dashboardChanges.ts). When the
//      run sent answers or brought in changes, it first asks the database again what waits, because both change it;
//   5. puts each sent answer in Sent, where its files become parts of that mail and leave the Storage bucket
//      mail-answer-files, and once a day moves mail older than two years the dashboard does not keep to Trash. Trash
//      empties itself on the server after 30 days.
// The database puts every mail in its conversation and tells whoever holds the mailbox (migration
// create_mailboxes_and_conversations). A file stays in the mailbox: mail-attachment fetches it when someone opens it.
//
// It needs a mail server with MOVE, UIDPLUS and CONDSTORE (Dovecot, as on DirectAdmin, has all three); a mailbox whose
// server lacks one answers error with the missing names in its message, and nothing in it changes. The folders it found
// are in mail_folders. A lease (mailboxes.syncing_until) keeps two runs from working on one mailbox at once, so an
// answer is never sent twice; a run lets go of every mailbox it claimed at the end, with how it went.
//
// When signing in fails, that mailbox is skipped for 30 minutes (paused_until, with the server's answer in last_error)
// and the run goes on with the next one: a wrong password then fails twice an hour instead of sixty times, which keeps
// DirectAdmin from blocking the address for too many failed logins. Any other error is kept in last_error as well, and
// the mailbox is tried again the next minute.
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
import type { Answer } from './answers.ts';
import { pushDashboardChanges, sweepOldMail } from './dashboardChanges.ts';
import type { DashboardChanges } from './dashboardChanges.ts';
import { completeFolders, findChangedFolders, saveFolderBase } from './folders.ts';
import type { Mailbox, MailFolder, SupabaseAdmin } from './folders.ts';
import { bringInServerChanges } from './serverChanges.ts';

// Everything that waits in one mailbox, as find_mail_sync_work lists it: the answers to send, to put in Sent, and whose
// files are to move into the copy in Sent, and what the dashboard changed.
type MailSyncWork = DashboardChanges & {
	answers_to_send: Answer[];
	answers_to_file: Answer[];
	answers_with_files: Answer[];
};

// A mailbox this run holds, as start_mail_sync gives it: its row, its folders and its work.
type ClaimedMailbox = Mailbox & {
	folders: MailFolder[];
	work: MailSyncWork;
};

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

// The extensions mail-sync relies on: MOVE moves a mail at once (without it a move is a copy and a delete), UIDPLUS
// gives a moved or appended mail's new UID. CONDSTORE, which lists only the mails whose flags changed, is checked
// beside them, because QRESYNC includes it.
const REQUIRED_EXTENSIONS = ['MOVE', 'UIDPLUS'];

const errorResponse = (message: string): Response => Response.json({ status: 'error', message }, { status: 500 });

// Adds a row for every address of the secrets that has none yet, claims the mailboxes no other run holds, and gives those
// with their folders and work; an address left out is held by another run.
const startMailSync = async (admin: SupabaseAdmin, accounts: MailAccount[]): Promise<ClaimedMailbox[]> => {
	const { data, error } = await admin.rpc('start_mail_sync', { addresses: accounts.map((account) => account.address) });

	if (error) {
		throw error;
	}

	return data as ClaimedMailbox[];
};

// Lets go of the mailboxes this run held, and stores how it went for each (by its address).
const finishMailSync = async (admin: SupabaseAdmin, results: MailboxResult[]) => {
	if (results.length === 0) {
		return;
	}

	const { error } = await admin.rpc('finish_mail_sync', { results });

	if (error) {
		throw error;
	}
};

// What waits in a mailbox now, after this run changed what the lists depend on.
const findMailSyncWork = async (admin: SupabaseAdmin, mailboxId: number): Promise<MailSyncWork> => {
	const { data, error } = await admin.rpc('find_mail_sync_work', { target_mailbox_id: mailboxId });

	if (error) {
		throw error;
	}

	return data as MailSyncWork;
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
// that stops later does not. The work from the start of the run still holds unless this run sent answers (they now wait
// for Sent) or brought in changes (which can settle a read state or an archive the dashboard changed); then it is asked
// for again.
const syncWithServer = (admin: SupabaseAdmin, mailbox: ClaimedMailbox, settings: MailSettings, hasSent: boolean) => withMailServer(settings, async (client) => {
	checkExtensions(client);

	const folders = await completeFolders(admin, client, mailbox.id, mailbox.folders);
	const changed = await findChangedFolders(admin, client, folders);
	const { fetched, readUpTo } = await bringInServerChanges(admin, client, mailbox, folders, changed, settings.host);

	await saveFolderBase(admin, folders, changed, readUpTo);

	const work = hasSent || changed.length > 0 ? await findMailSyncWork(admin, mailbox.id) : mailbox.work;

	await pushDashboardChanges(admin, client, mailbox.id, folders, work);

	const filed = await copyAnswersToSent(admin, client, work.answers_to_file, folders.sent, settings.user);

	await moveSentAnswerFiles(admin, [...work.answers_with_files, ...filed], settings.user);
	const swept = await sweepOldMail(admin, client, mailbox, folders);

	return {
		fetched,
		appended: filed.length,
		swept,
	};
});

// Syncs one mailbox this run holds. A refused sign-in pauses it (finish_mail_sync); any other error is kept and the
// next run tries again.
const syncMailbox = async (admin: SupabaseAdmin, mailbox: ClaimedMailbox, settings: MailSettings): Promise<MailboxResult> => {
	try {
		const { sent, failed } = await sendWaitingAnswers(admin, mailbox.work.answers_to_send, settings);
		const counts = await syncWithServer(admin, mailbox, settings, sent > 0);

		return {
			address: mailbox.address,
			status: 'synced',
			sent,
			failed,
			...counts,
		};
	} catch (syncError) {
		return {
			address: mailbox.address,
			status: isLoginFailure(syncError) ? 'login_failed' : 'error',
			message: String(syncError).slice(0, 1000),
		};
	}
};

// One mailbox this run holds: skipped while it is paused, an error without its password (a sign-in without one would
// count as a failed login at the mail server), else synced.
const runMailbox = async (admin: SupabaseAdmin, mailbox: ClaimedMailbox, account: MailAccount, host: string): Promise<MailboxResult> => {
	if (isPaused(mailbox)) {
		return {
			address: mailbox.address,
			status: 'paused',
		};
	}

	if (!account.password) {
		return {
			address: mailbox.address,
			status: 'error',
			message: `MAIL_PASSWORD_${account.number} is missing`,
		};
	}

	return syncMailbox(admin, mailbox, {
		host,
		user: account.address,
		password: account.password,
	});
};

export default {
	// auth: 'secret': only a caller with the project's secret key gets in. That is the pg_cron job and the trigger on a
	// new answer, which read the key from Vault; the browser never has it.
	fetch: withSupabase({ auth: 'secret' }, async (_req, ctx) => {
		const host = Deno.env.get('MAIL_HOST');
		const accounts = readMailAccounts();

		if (!host || accounts.length === 0) {
			return Response.json({ status: 'not_configured' });
		}

		try {
			const claimed = await startMailSync(ctx.supabaseAdmin, accounts);
			const results: MailboxResult[] = [];

			// One after the other, so the mail server never sees more than one sign-in from this function at a time.
			for (const account of accounts) {
				const mailbox = claimed.find((row) => row.address === account.address);

				if (!mailbox) {
					results.push({
						address: account.address,
						status: 'busy',
					});
					continue;
				}

				results.push(await runMailbox(ctx.supabaseAdmin, mailbox, account, host));
			}

			await finishMailSync(ctx.supabaseAdmin, results.filter((result) => result.status !== 'busy'));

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
