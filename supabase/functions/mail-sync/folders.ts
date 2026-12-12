// What: the folders mail-sync works in per mailbox (inbox, archive, sent and trash), found on the server once and kept
// in mail_folders, which of them changed since the last run, and storing what the server said once a run brought it
// in; with what every step of a run shares: the mailbox row, the client's type, and splitting a long list of values
// over several requests.
// Why: a run that asks each folder one STATUS and finds all four values as stored has nothing to bring in, which is
// most minutes. A folder's version (UIDVALIDITY) and its starting point are stored the moment a run first reads them,
// before the run moves anything into it, so a run that stops halfway never leaves mail behind it unseen; a folder the
// server rebuilt is reset before any of its UIDs is used again.
// Use: const folders = await loadFolders(admin, client, mailbox.id); const changed = await findChangedFolders(…);
// …; await saveFolderBase(admin, folders, changed, readUpTo);

import type { SupabaseContext } from 'npm:@supabase/server@1.9.2';
import type { ImapFlow } from 'npm:imapflow@2.10.0';

// The client with the secret key, which the handler hands to every step.
export type SupabaseAdmin = SupabaseContext['supabaseAdmin'];

// A row of mailboxes, as far as mail-sync needs it.
export type Mailbox = {
	id: number;
	address: string;
	paused_until: string | null;
	old_mail_swept_on: string | null;
};

export type FolderRole = 'inbox' | 'archive' | 'sent' | 'trash';

// A row of mail_folders. UIDVALIDITY and HIGHESTMODSEQ are text: ImapFlow reads them as BigInt.
export type MailFolder = {
	id: number;
	role: FolderRole;
	path: string;
	uid_validity: string | null;
	last_uid: number | null;
	highest_modseq: string | null;
	message_count: number | null;
};

export type MailFolders = Record<FolderRole, MailFolder>;

// What STATUS said about a folder at the start of the run.
export type FolderStatus = {
	uidValidity: string;
	uidNext: number;
	messages: number;
	highestModseq: string;
};

// A folder that changed since the last run, with what the server says now.
export type ChangedFolder = {
	folder: MailFolder;
	status: FolderStatus;
};

// How many values one filter of a request (`.in(…)`) or one IMAP command carries, so neither grows too long.
const CHUNK_SIZE = 50;

export const toChunks = <Item>(items: Item[]): Item[][] => {
	const chunks: Item[][] = [];

	for (let start = 0; start < items.length; start += CHUNK_SIZE) {
		chunks.push(items.slice(start, start + CHUNK_SIZE));
	}

	return chunks;
};

const FOLDER_COLUMNS = 'id, role, path, uid_validity, last_uid, highest_modseq, message_count';

const ROLES: FolderRole[] = ['inbox', 'archive', 'sent', 'trash'];

// Each folder but the inbox by its special-use flag (RFC 6154), and the name it gets when the server has none.
const SPECIAL_FOLDERS: Record<Exclude<FolderRole, 'inbox'>, { flag: string; name: string }> = {
	archive: {
		flag: '\\Archive',
		name: 'Archive',
	},
	sent: {
		flag: '\\Sent',
		name: 'Sent',
	},
	trash: {
		flag: '\\Trash',
		name: 'Trash',
	},
};

// The path of each role on the server. ImapFlow gives a folder its special use from the server's flag, or else from
// its name in many languages ("Verzonden items"). A missing folder is made; ImapFlow puts it under the server's
// namespace and subscribes to it, so webmail shows it too.
const findFolderPaths = async (client: ImapFlow, roles: FolderRole[]): Promise<Partial<Record<FolderRole, string>>> => {
	const list = await client.list();
	const paths: Partial<Record<FolderRole, string>> = {};

	for (const role of roles) {
		if (role === 'inbox') {
			paths.inbox = 'INBOX';
			continue;
		}

		const { flag, name } = SPECIAL_FOLDERS[role];
		const existing = list.find((folder) => folder.specialUse === flag);

		paths[role] = existing ? existing.path : (await client.mailboxCreate(name)).path;
	}

	return paths;
};

// The four folders of a mailbox, from mail_folders; the ones it has no row for yet are found on the server first.
export const loadFolders = async (admin: SupabaseAdmin, client: ImapFlow, mailboxId: number): Promise<MailFolders> => {
	const { data, error } = await admin
		.from('mail_folders')
		.select(FOLDER_COLUMNS)
		.eq('mailbox_id', mailboxId)
		.returns<MailFolder[]>();

	if (error) {
		throw error;
	}

	const missingRoles = ROLES.filter((role) => !data.some((folder) => folder.role === role));

	if (missingRoles.length > 0) {
		const paths = await findFolderPaths(client, missingRoles);
		const { data: added, error: addError } = await admin
			.from('mail_folders')
			.insert(missingRoles.map((role) => ({
				mailbox_id: mailboxId,
				role,
				path: paths[role],
			})))
			.select(FOLDER_COLUMNS)
			.returns<MailFolder[]>();

		if (addError) {
			throw addError;
		}

		data.push(...added);
	}

	return Object.fromEntries(data.map((folder) => [folder.role, folder])) as MailFolders;
};

// One STATUS of a folder, with the four values a run compares.
const readStatus = async (client: ImapFlow, path: string): Promise<FolderStatus> => {
	const answer = await client.status(path, {
		uidValidity: true,
		uidNext: true,
		messages: true,
		highestModseq: true,
	});

	if (!answer || answer.uidValidity === undefined || answer.uidNext === undefined || answer.messages === undefined || answer.highestModseq === undefined) {
		throw new Error(`The mail server gave no full STATUS of ${path}`);
	}

	return {
		uidValidity: answer.uidValidity.toString(),
		uidNext: answer.uidNext,
		messages: answer.messages,
		highestModseq: answer.highestModseq.toString(),
	};
};

// Stores the version of a folder and where reading new mail starts, the first time a run reads it (a new folder, or
// one the server rebuilt): from its newest mail on, so a new mailbox brings in no old mail. An inbox the deployed
// mail-sync already read keeps how far it got.
const storeStartingPoint = async (admin: SupabaseAdmin, folder: MailFolder, status: FolderStatus, isRebuilt: boolean) => {
	folder.uid_validity = status.uidValidity;
	folder.last_uid = isRebuilt || folder.last_uid === null ? status.uidNext - 1 : folder.last_uid;

	const { error } = await admin
		.from('mail_folders')
		.update({
			uid_validity: folder.uid_validity,
			last_uid: folder.last_uid,
		})
		.eq('id', folder.id);

	if (error) {
		throw error;
	}
};

// Asks the server about the inbox, Archive and Sent, one STATUS each (Trash only receives). A folder the server rebuilt
// is reset first (reset_mail_folder empties the UIDs stored for it). One whose four values all match the stored ones has
// not changed and is left out.
export const findChangedFolders = async (admin: SupabaseAdmin, client: ImapFlow, folders: MailFolders): Promise<ChangedFolder[]> => {
	const changed: ChangedFolder[] = [];

	for (const folder of [folders.inbox, folders.archive, folders.sent]) {
		const status = await readStatus(client, folder.path);
		const isRebuilt = folder.uid_validity !== null && folder.uid_validity !== status.uidValidity;

		if (isRebuilt) {
			const { error } = await admin.rpc('reset_mail_folder', {
				target_folder_id: folder.id,
				new_uid_validity: status.uidValidity,
			});

			if (error) {
				throw error;
			}

			folder.highest_modseq = null;
		}

		if (isRebuilt || folder.uid_validity === null || folder.last_uid === null) {
			await storeStartingPoint(admin, folder, status, isRebuilt);
		}

		const isUnchanged = folder.highest_modseq === status.highestModseq
			&& folder.message_count === status.messages
			&& folder.last_uid !== null
			&& folder.last_uid >= status.uidNext - 1;

		if (!isUnchanged) {
			changed.push({
				folder,
				status,
			});
		}
	}

	return changed;
};

// Stores what the server said at the start of the run, now that the run has brought it in, and how far each folder's
// new mail was read. The next run then sees only what changed after; what this run changes itself shows again once
// and changes nothing.
export const saveFolderBase = async (admin: SupabaseAdmin, folders: MailFolders, changed: ChangedFolder[], readUpTo: Map<number, number>) => {
	for (const folder of [folders.inbox, folders.archive, folders.sent]) {
		const status = changed.find((item) => item.folder.id === folder.id)?.status;
		const lastUid = readUpTo.get(folder.id) ?? folder.last_uid;

		if (!status && lastUid === folder.last_uid) {
			continue;
		}

		const { error } = await admin
			.from('mail_folders')
			.update(status
				? {
					highest_modseq: status.highestModseq,
					message_count: status.messages,
					last_uid: lastUid,
				}
				: { last_uid: lastUid })
			.eq('id', folder.id);

		if (error) {
			throw error;
		}
	}
};
