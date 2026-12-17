// What: brings onto the mail server what changed in the dashboard: read and unread, a conversation archived or brought
// back (its mails move to Archive or back to the inbox), the mail on the Trash list (mail_server_removals), and once a
// day the mail the dashboard does not know that is older than two years, which goes to Trash as well.
// Why: the dashboard and the mailbox show the same mail, and the two-year retention period holds for the whole mailbox,
// not only for the mail the dashboard keeps. Trash empties itself on the server after 30 days. What the dashboard
// changed comes from the database (find_mail_sync_work), which holds the rule for each list.
// Use: await pushDashboardChanges(admin, client, mailbox.id, folders, work); await sweepOldMail(admin, client, mailbox, folders);

import type { ImapFlow } from 'npm:imapflow@2.10.0';

import { withFolder } from '../_shared/mailServer.ts';
import { toChunks } from './folders.ts';
import type { Mailbox, MailFolder, MailFolders, SupabaseAdmin } from './folders.ts';

// A mail as these steps move or mark it: its row and its place on the server.
export type PlacedMail = {
	id: number;
	folder_id: number;
	imap_uid: number;
};

// A mail on the Trash list, with the UIDVALIDITY its UID belongs to.
export type ServerRemoval = {
	id: number;
	folder_id: number;
	uid: number;
	uid_validity: string | null;
};

// What the dashboard changed, as find_mail_sync_work lists it: mails read or unread there, mails of a conversation
// archived (still in the inbox) or brought back (still in Archive), a batch of each a run so no run spends long between
// moving mail and storing where it went, and the Trash list.
export type DashboardChanges = {
	to_read: PlacedMail[];
	to_unread: PlacedMail[];
	to_archive: PlacedMail[];
	to_inbox: PlacedMail[];
	removals: ServerRemoval[];
};

// How long mail the dashboard does not know stays in the mailbox, and how many of those one run moves per folder; the
// day counts as swept once a folder has none left.
const KEPT_YEARS = 2;
const SWEEP_SIZE = 500;

// Sets or clears \Seen on the server and stores it as the new base, a chunk at a time.
const pushSeen = async (admin: SupabaseAdmin, client: ImapFlow, mails: PlacedMail[], isSeen: boolean) => {
	for (const chunk of toChunks(mails)) {
		const uids = chunk.map((mail) => mail.imap_uid);

		if (isSeen) {
			await client.messageFlagsAdd(uids, ['\\Seen'], { uid: true });
		} else {
			await client.messageFlagsRemove(uids, ['\\Seen'], { uid: true });
		}

		const { error } = await admin
			.from('mail_messages')
			.update({ is_seen_on_server: isSeen })
			.in('id', chunk.map((mail) => mail.id));

		if (error) {
			throw error;
		}
	}
};

// Read and unread from the dashboard to the server (\Seen), in the inbox and Archive.
const pushReadState = async (admin: SupabaseAdmin, client: ImapFlow, folders: MailFolders, changes: DashboardChanges) => {
	for (const folder of [folders.inbox, folders.archive]) {
		const read = changes.to_read.filter((mail) => mail.folder_id === folder.id);
		const unread = changes.to_unread.filter((mail) => mail.folder_id === folder.id);

		if (read.length > 0 || unread.length > 0) {
			await withFolder(client, folder.path, { readOnly: false }, async () => {
				await pushSeen(admin, client, read, true);
				await pushSeen(admin, client, unread, false);
			});
		}
	}
};

// Moves mails from one folder to another and stores their new place (MOVE, with UIDPLUS giving the new UIDs). A mail
// the server did not move had already left the folder: its row stays, and the next run's check of that folder removes
// it. A mail the dashboard deleted while it moved has no row to store its place in: its new place goes on the Trash list.
const moveMail = async (admin: SupabaseAdmin, client: ImapFlow, mailboxId: number, mails: PlacedMail[], from: MailFolder, to: MailFolder) => {
	const result = await withFolder(client, from.path, { readOnly: false }, () => client.messageMove(mails.map((mail) => mail.imap_uid), to.path, { uid: true }));
	const uidMap = result ? result.uidMap : undefined;
	const uidValidity = result ? result.uidValidity?.toString() ?? null : null;

	for (const mail of mails) {
		const newUid = uidMap?.get(mail.imap_uid);

		if (newUid === undefined) {
			continue;
		}

		const { data, error } = await admin
			.from('mail_messages')
			.update({
				folder_id: to.id,
				imap_uid: newUid,
			})
			.eq('id', mail.id)
			.select('id');

		if (error) {
			throw error;
		}

		if (data.length === 0 && to.role !== 'trash') {
			const { error: queueError } = await admin.from('mail_server_removals').insert({
				mailbox_id: mailboxId,
				folder_id: to.id,
				uid: newUid,
				uid_validity: uidValidity,
			});

			if (queueError) {
				throw queueError;
			}
		}
	}
};

// Archive and un-archive from the dashboard to the server.
const pushArchiveState = async (admin: SupabaseAdmin, client: ImapFlow, mailboxId: number, folders: MailFolders, changes: DashboardChanges) => {
	if (changes.to_archive.length > 0) {
		await moveMail(admin, client, mailboxId, changes.to_archive, folders.inbox, folders.archive);
	}

	if (changes.to_inbox.length > 0) {
		await moveMail(admin, client, mailboxId, changes.to_inbox, folders.archive, folders.inbox);
	}
};

// The Trash list: each mail moves to the server's Trash while the folder is still the version its UID belongs to (the
// same UIDVALIDITY, or none stored yet: a mail listed before mail-sync first read the folder, whose UID the deployed
// sync had from that same version; a rebuild empties the list). Either way it leaves the list.
const pushRemovals = async (admin: SupabaseAdmin, client: ImapFlow, folders: MailFolders, removals: ServerRemoval[]) => {
	for (const folder of [folders.inbox, folders.archive, folders.sent]) {
		const movable = removals.filter((removal) => removal.folder_id === folder.id && (removal.uid_validity === null || removal.uid_validity === folder.uid_validity));

		if (movable.length > 0) {
			await withFolder(client, folder.path, { readOnly: false }, async () => {
				for (const chunk of toChunks(movable)) {
					await client.messageMove(chunk.map((removal) => removal.uid), folders.trash.path, { uid: true });
				}
			});
		}
	}

	for (const chunk of toChunks(removals)) {
		const { error: deleteError } = await admin
			.from('mail_server_removals')
			.delete()
			.in('id', chunk.map((removal) => removal.id));

		if (deleteError) {
			throw deleteError;
		}
	}
};

// Everything the dashboard changed since the last run: read and unread, archiving, and the Trash list.
export const pushDashboardChanges = async (admin: SupabaseAdmin, client: ImapFlow, mailboxId: number, folders: MailFolders, changes: DashboardChanges) => {
	await pushReadState(admin, client, folders, changes);
	await pushArchiveState(admin, client, mailboxId, folders, changes);
	await pushRemovals(admin, client, folders, changes.removals);
};

// The UIDs among these the dashboard keeps in this folder.
const loadKnownUids = async (admin: SupabaseAdmin, folder: MailFolder, uids: number[]): Promise<Set<number>> => {
	const known = new Set<number>();

	for (const chunk of toChunks(uids)) {
		const { data, error } = await admin
			.from('mail_messages')
			.select('imap_uid')
			.eq('folder_id', folder.id)
			.in('imap_uid', chunk)
			.returns<{ imap_uid: number }[]>();

		if (error) {
			throw error;
		}

		for (const row of data) {
			known.add(row.imap_uid);
		}
	}

	return known;
};

// Moves up to SWEEP_SIZE mails of one folder that arrived before `before` and that the dashboard does not keep to
// Trash. Returns how many it moved, and whether the folder has none left.
const sweepFolder = async (admin: SupabaseAdmin, client: ImapFlow, folder: MailFolder, trash: MailFolder, before: Date) => withFolder(client, folder.path, { readOnly: false }, async () => {
	const uids = await client.search({ before }, { uid: true });

	if (!Array.isArray(uids) || uids.length === 0) {
		return {
			swept: 0,
			isDone: true,
		};
	}

	const known = await loadKnownUids(admin, folder, uids);
	const unknown = uids.filter((uid) => !known.has(uid));
	const thisRun = unknown.slice(0, SWEEP_SIZE);

	for (const chunk of toChunks(thisRun)) {
		await client.messageMove(chunk, trash.path, { uid: true });
	}

	return {
		swept: thisRun.length,
		isDone: unknown.length <= SWEEP_SIZE,
	};
});

// Once a day: the mail in the inbox, Archive and Sent that arrived more than two years ago and that the dashboard does
// not keep (from before mail-sync first saw the mailbox, sent from webmail) goes to Trash. Mail the dashboard keeps
// stays: the nightly clean-up removes its conversation when its time comes. Returns how many mails went.
export const sweepOldMail = async (admin: SupabaseAdmin, client: ImapFlow, mailbox: Mailbox, folders: MailFolders): Promise<number> => {
	const today = new Date().toISOString().slice(0, 10);

	if (mailbox.old_mail_swept_on === today) {
		return 0;
	}

	const before = new Date();
	let swept = 0;
	let isDone = true;

	before.setFullYear(before.getFullYear() - KEPT_YEARS);

	for (const folder of [folders.inbox, folders.archive, folders.sent]) {
		const result = await sweepFolder(admin, client, folder, folders.trash, before);

		swept += result.swept;
		isDone = isDone && result.isDone;
	}

	if (isDone) {
		const { error } = await admin.from('mailboxes').update({ old_mail_swept_on: today }).eq('id', mailbox.id);

		if (error) {
			throw error;
		}
	}

	return swept;
};
