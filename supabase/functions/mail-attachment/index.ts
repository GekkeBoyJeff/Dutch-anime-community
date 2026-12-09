// Edge Function mail-attachment: hands one file of a mail to the dashboard, straight from the mailbox. Opening a file
// in "Berichten › Mail" calls it with the file's id. It signs in to the mailbox of that mail read-only over IMAP and
// fetches only that part of the mail, by the mail's IMAP number (mail_messages.imap_uid) and the file's part
// (mail_attachments.part). Nothing is kept: the file stays in the mailbox, and its row only says where it is.
//
// Who may: the caller's own session token (auth: 'user'), and the file is looked up with the caller's own client, so
// RLS (private.can_use_mailbox) decides: whoever may use the mailbox finds its files, anyone else finds nothing.
//
// Its secrets are mail-sync's: MAIL_HOST and, per mailbox, MAIL_ADDRESS_n with MAIL_PASSWORD_n.
//
// Answers with the file's bytes as application/octet-stream, so supabase-js hands every kind of file over as a Blob;
// the dashboard knows the file's real type and name from its row, and shows only a PDF, a picture or plain text in a
// tab (openAttachment). Or with JSON { status }:
//   bad_request     the body has no numeric attachment_id
//   not_found       no such file, or not one the caller may open
//   paused          signing in to the mailbox failed a moment ago (mail-sync's pause); nothing is tried now
//   login_failed    the mail server refused the sign-in
//   gone            the mail or the file is no longer in the mailbox
//   not_configured  the secrets for the mailbox are missing
//   error           the database or the mail server refused something else

import { withSupabase } from 'npm:@supabase/server@1.9.2';

import { isLoginFailure, isPaused, readMailAccounts, withReadOnlyInbox } from '../_shared/mailServer.ts';
import type { MailSettings } from '../_shared/mailServer.ts';

// A file as the caller's client finds it: where it is in its mail, and the mailbox that mail came to.
type AttachmentLocation = {
	part: string;
	mail: {
		imap_uid: number | null;
		mailbox: {
			address: string;
			paused_until: string | null;
		};
	};
};

const statusResponse = (status: string, httpStatus: number): Response => Response.json({ status }, { status: httpStatus });

// Fetches one part of one mail from the inbox, read-only. Null when the mail or the part is gone.
const fetchPart = (settings: MailSettings, uid: number, part: string) => withReadOnlyInbox(settings, async (client) => {
	const parts = await client.downloadMany(String(uid), [part], { uid: true });

	return parts[part]?.content ?? null;
});

export default {
	// auth: 'user': only a signed-in member may call this, with their own session token. withSupabase checks that token
	// before this code runs, answers the browser's CORS preflight, and hands over ctx.supabase, the client as that
	// member, so RLS applies to the lookup below.
	fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
		const { attachment_id: attachmentId } = await req.json().catch(() => ({}));

		if (!Number.isInteger(attachmentId)) {
			return statusResponse('bad_request', 400);
		}

		const { data: attachment, error } = await ctx.supabase
			.from('mail_attachments')
			.select('part, mail:mail_messages (imap_uid, mailbox:mailboxes (address, paused_until))')
			.eq('id', attachmentId)
			.maybeSingle<AttachmentLocation>();

		if (error) {
			return Response.json({ status: 'error', message: error.message }, { status: 500 });
		}

		if (!attachment) {
			return statusResponse('not_found', 404);
		}

		const { imap_uid: uid, mailbox } = attachment.mail;

		if (uid === null) {
			return statusResponse('gone', 404);
		}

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
			}, uid, attachment.part);

			if (!content) {
				return statusResponse('gone', 404);
			}

			// A Response takes plain bytes; ImapFlow gives a Node Buffer. The headers are for whoever opens this answer
			// straight in a browser: save it, never guess its type, and run nothing in it, because a file from a stranger
			// (HTML, SVG) could carry script.
			return new Response(new Uint8Array(content), {
				headers: {
					'Content-Type': 'application/octet-stream',
					'Content-Disposition': 'attachment',
					'X-Content-Type-Options': 'nosniff',
					'Content-Security-Policy': 'sandbox',
				},
			});
		} catch (fetchError) {
			if (isLoginFailure(fetchError)) {
				return statusResponse('login_failed', 502);
			}

			return Response.json({ status: 'error', message: String(fetchError) }, { status: 500 });
		}
	}),
};
