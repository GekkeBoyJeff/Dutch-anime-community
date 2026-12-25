// Edge Function mail-attachment: hands one file of a mail to the dashboard, straight from the mailbox, when someone
// opens it in "Berichten". The file and its mail are looked up with the caller's own client, so RLS decides who may;
// where that mail is on the server is mail-sync's bookkeeping, looked up with the secret key only once the caller found
// the file. Then it signs in to the mailbox over IMAP (mail-sync's secrets) and fetches only that part, read-only;
// nothing is kept. An IMAP number belongs to one version of a folder (UIDVALIDITY), so a folder the server rebuilt
// since mail-sync read it answers gone, never a part of a different mail.
//
// Answers with the file's bytes as application/octet-stream (supabase-js hands any file over as a Blob), or as JSON
// { status }: bad_request, not_found (no such file, or not one the caller may open), paused (mail-sync's pause after a
// refused sign-in), login_failed, gone (no longer in the mailbox), not_configured (no secrets for it) or error.

import { withSupabase } from 'npm:@supabase/server@1.9.2';

import { isLoginFailure, isPaused, readMailAccounts, withFolder, withMailServer } from '../_shared/mailServer.ts';
import type { MailSettings } from '../_shared/mailServer.ts';
import { errorResponse, fileResponse, statusResponse } from '../_shared/respond.ts';

// A file as the caller's client finds it: where it is in its mail, that mail's IMAP number and the folder it is in. The
// file of an answer has no part until mail-sync has put the answer in Sent; until then the dashboard opens it from the
// bucket mail-answer-files itself.
type FoundAttachment = {
	part: string | null;
	mail: {
		imap_uid: number | null;
		folder_id: number | null;
	};
};

// A mail's folder as mail-sync keeps it, with its mailbox.
type MailFolderLocation = {
	path: string;
	uid_validity: string | null;
	mailbox: {
		address: string;
		paused_until: string | null;
	};
};

// Fetches one part of one mail from its folder, read-only. Null when the mail or the part is gone, or when the folder is
// no longer the version the mail's number belongs to.
const fetchPart = (settings: MailSettings, folder: { path: string; uid_validity: string }, uid: number, part: string) => withMailServer(settings, (client) => withFolder(client, folder.path, { readOnly: true }, async () => {
	if (!client.mailbox || client.mailbox.uidValidity.toString() !== folder.uid_validity) {
		return null;
	}

	const parts = await client.downloadMany(String(uid), [part], { uid: true });

	return parts[part]?.content ?? null;
}));

export default {
	// auth: 'user': only a signed-in member may call this, with their own session token. withSupabase checks that token
	// before this code runs, answers the browser's CORS preflight, and hands over ctx.supabase, the client as that
	// member, so RLS applies to the lookup of the file, and ctx.supabaseAdmin, the client with the secret key, for where
	// its mail is on the server.
	fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
		const { attachment_id: attachmentId } = await req.json().catch(() => ({}));

		if (!Number.isInteger(attachmentId)) {
			return statusResponse('bad_request', 400);
		}

		const { data: attachment, error } = await ctx.supabase
			.from('mail_attachments')
			.select('part, mail:mail_messages (imap_uid, folder_id)')
			.eq('id', attachmentId)
			.maybeSingle<FoundAttachment>();

		if (error) {
			return errorResponse(error.message);
		}

		if (!attachment) {
			return statusResponse('not_found', 404);
		}

		const { imap_uid: uid, folder_id: folderId } = attachment.mail;
		const { part } = attachment;

		// No number or no folder: the mail is not on the server; no part: the file is not in the mail on the server yet.
		// Either way there is nothing to ask the server for.
		if (uid === null || folderId === null || part === null) {
			return statusResponse('gone', 404);
		}

		// With the secret key, because the Oyabun may open the files of a form's conversation (private.can_use_forms) but
		// may not read mail_folders or mailboxes (private.can_use_mailbox).
		const { data: folder, error: folderError } = await ctx.supabaseAdmin
			.from('mail_folders')
			.select('path, uid_validity, mailbox:mailboxes (address, paused_until)')
			.eq('id', folderId)
			.single<MailFolderLocation>();

		if (folderError || !folder) {
			return errorResponse(folderError?.message);
		}

		// A folder whose version mail-sync has not read yet: its number cannot be trusted.
		if (!folder.uid_validity) {
			return statusResponse('gone', 404);
		}

		const { mailbox } = folder;

		// While mail-sync pauses the mailbox after a refused sign-in, this does not try either.
		if (isPaused(mailbox)) {
			return statusResponse('paused', 503);
		}

		const host = Deno.env.get('MAIL_HOST');
		const account = readMailAccounts().find((item) => item.address === mailbox.address);

		if (!host || !account?.password) {
			return statusResponse('not_configured', 503);
		}

		try {
			const content = await fetchPart({
				host,
				user: mailbox.address,
				password: account.password,
			}, {
				path: folder.path,
				uid_validity: folder.uid_validity,
			}, uid, part);

			if (!content) {
				return statusResponse('gone', 404);
			}

			// A Response takes plain bytes; ImapFlow gives a Node Buffer.
			return fileResponse(new Uint8Array(content));
		} catch (fetchError) {
			if (isLoginFailure(fetchError)) {
				return statusResponse('login_failed', 502);
			}

			return errorResponse(String(fetchError));
		}
	}),
};
