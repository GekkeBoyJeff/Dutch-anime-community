// What: brings into the dashboard what changed on the mail server since the last run: new mail in the inbox, mail moved
// between folders (found again by its Message-ID), read and unread, mail that left a folder, and a conversation archived
// or brought back by moving a mail of it to or from Archive in webmail.
// Why: the dashboard and the mailbox show the same mail. What each changed folder holds is listed first, then every
// move is found, and only then does a mail that is in no list count as gone, so a mail moved in webmail, also during a
// run, keeps its place in the dashboard instead of being removed.
// Use: const { fetched, readUpTo } = await bringInServerChanges(admin, client, mailbox, folders, changed, host);

import type { Buffer } from 'node:buffer';

import type { ImapFlow } from 'npm:imapflow@2.10.0';
import { htmlToText } from 'npm:html-to-text@9.0.5';
import { simpleParser } from 'npm:mailparser@3.14.1';
import sanitizeHtml from 'npm:sanitize-html@2.18.2';

import { withFolder } from '../_shared/mailServer.ts';
import { reportDelivery } from './deliveryReports.ts';
import { toChunks } from './folders.ts';
import type { ChangedFolder, Mailbox, MailFolder, MailFolders, SupabaseAdmin } from './folders.ts';

// One mail as a folder lists it: its UID, whether it is read, and its Message-ID.
type ListedMail = {
	uid: number;
	isSeen: boolean;
	messageId: string;
};

// A stored mail as these steps compare it.
type StoredMail = {
	id: number;
	message_id: string;
	folder_id: number | null;
	imap_uid: number | null;
	conversation_id: number;
	direction: 'in' | 'out';
	read_at: string | null;
	is_seen_on_server: boolean | null;
};

// What a changed folder held when it was listed: its UIDs, and the highest UID that list could hold.
type FolderList = {
	uids: number[];
	uidSet: Set<number>;
	upTo: number;
};

// The lists of the folders that changed this run, by folder id.
type FolderLists = Map<number, FolderList>;

const STORED_MAIL_COLUMNS = 'id, message_id, folder_id, imap_uid, conversation_id, direction, read_at, is_seen_on_server';

// How many new mails one run fetches in full per mailbox; the rest follows a minute later.
const BATCH_SIZE = 25;

// The longest texts the table takes (its check constraints), how many Cc addresses it keeps, and how many Message-IDs
// of a References header are kept: the newest ones, which name the mails closest to this one.
const MAX_BODY_LENGTH = 200000;
const MAX_SUBJECT_LENGTH = 1000;
const MAX_NAME_LENGTH = 200;
const MAX_CC_ADDRESSES = 50;
const MAX_HEADER_LENGTH = 1000;
const MAX_REFERENCES = 50;
const MAX_HTML_LENGTH = 200000;
const MAX_CONTENT_ID_LENGTH = 998;

// What the HTML of a mail that came in may hold once it is stored: the markup mail apps write a mail and a signature
// with, and the attributes that lay it out. No script, style element, frame, object, form, field, button, link, meta or
// base, and no on… attribute: none of them is in these lists. This is where a mail is cleaned; the dashboard shows it in
// a frame in which nothing can run and that loads nothing from the web, with DOMPurify's own cleaning as a safety net.
const MAIL_TAGS = [
	'p', 'div', 'span', 'br', 'b', 'strong', 'i', 'em', 'u', 's', 'sub', 'sup', 'small', 'a', 'ul', 'ol', 'li', 'table',
	'thead', 'tbody', 'tfoot', 'caption', 'colgroup', 'col', 'tr', 'td', 'th', 'img', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
	'blockquote', 'pre', 'hr', 'font', 'center',
];
const MAIL_ATTRIBUTES = [
	'style', 'class', 'id', 'dir', 'lang', 'title', 'align', 'valign', 'width', 'height', 'bgcolor', 'border',
	'cellpadding', 'cellspacing', 'colspan', 'rowspan', 'span', 'nowrap', 'color', 'face', 'size', 'start', 'type',
];

// A link may go to a web page or an e-mail address, a picture may be a part of the mail (cid:), a picture on the web
// over https, or a picture written into the mail itself. sanitize-html lets a relative address through, which leads
// nowhere in a mail, so these are checked on every address.
const LINK_PATTERN = /^(?:https?:|mailto:)/i;
const PICTURE_PATTERN = /^(?:cid:|https:|data:image\/)/i;
const PART_PREFIX = /^cid:/i;
const WEB_PREFIX = /^https:/i;

// The most pictures from the web one mail keeps: each is a call of mail-image when the mail is opened, so a mail cannot
// make the dashboard fetch hundreds. mail-image fetches none past them (MAX_WEB_PICTURES in mail-image/index.ts).
const MAX_WEB_PICTURES = 30;

// The parts of the mail sanitize-html drops with their text: everything in the head (the title, Word's settings) and
// what never shows as text.
const HIDDEN_TAGS = ['head', 'title', 'script', 'style', 'noscript', 'textarea', 'option', 'iframe', 'object', 'xml'];

// A mail's HTML as it is stored, and the Content-IDs of the parts of the mail it shows (<img src="cid:…">).
type CleanMail = {
	html: string | null;
	partIds: Set<string>;
};

// The HTML of a mail that came in, cleaned to the lists above, every link opening in a new tab without telling the site
// where it came from. A picture without an allowed address goes, and so does every picture from the web after the first
// MAX_WEB_PICTURES. Null for a mail without HTML, one with nothing left, or one too long for the table: its bubble then
// shows the text, and none of its parts is a picture in it.
const cleanIncomingHtml = (html: string | false): CleanMail => {
	const webPictures = new Set<string>();
	const partIds = new Set<string>();
	const noHtml = {
		html: null,
		partIds: new Set<string>(),
	};

	if (!html) {
		return noHtml;
	}

	// Whether a picture keeps its address: counts the pictures from the web, and notes the parts of the mail it shows.
	const keepPicture = (src: string): boolean => {
		if (!PICTURE_PATTERN.test(src)) {
			return false;
		}

		if (WEB_PREFIX.test(src) && !webPictures.has(src) && webPictures.size >= MAX_WEB_PICTURES) {
			return false;
		}

		if (WEB_PREFIX.test(src)) {
			webPictures.add(src);
		}

		if (PART_PREFIX.test(src)) {
			partIds.add(src.replace(PART_PREFIX, ''));
		}

		return true;
	};

	const cleanHtml = sanitizeHtml(html, {
		allowedTags: MAIL_TAGS,
		allowedAttributes: {
			'*': MAIL_ATTRIBUTES,
			a: ['href', 'target', 'rel'],
			img: ['src', 'alt'],
		},
		allowedSchemes: ['http', 'https', 'mailto'],
		allowedSchemesByTag: { img: ['cid', 'https', 'data'] },
		allowProtocolRelative: false,
		nonTextTags: HIDDEN_TAGS,
		transformTags: {
			a: (tagName: string, attribs: Record<string, string>) => {
				const { href, target: _target, rel: _rel, ...otherAttribs } = attribs;
				const link = href && LINK_PATTERN.test(href)
					? {
						href,
						target: '_blank',
						rel: 'noopener noreferrer',
					}
					: {};

				return {
					tagName,
					attribs: {
						...otherAttribs,
						...link,
					},
				};
			},
			img: (tagName: string, attribs: Record<string, string>) => {
				const { src, ...otherAttribs } = attribs;

				return {
					tagName,
					attribs: src && keepPicture(src)
						? {
							...otherAttribs,
							src,
						}
						: otherAttribs,
				};
			},
		},
		exclusiveFilter: (frame: { tag: string; attribs: Record<string, string> }) => frame.tag === 'img' && !frame.attribs.src,
	}).trim();

	if (cleanHtml === '' || cleanHtml.length > MAX_HTML_LENGTH) {
		return noHtml;
	}

	return {
		html: cleanHtml,
		partIds,
	};
};

// The mails of a folder in a range of UIDs, without their content. A mail without a Message-ID gets one made from its
// place, with the folder's UIDVALIDITY in it, so it never matches a different mail after the server rebuilt the folder.
const listMail = async (client: ImapFlow, folder: MailFolder, range: string, host: string): Promise<ListedMail[]> => {
	const messages = await client.fetchAll(range, {
		uid: true,
		flags: true,
		envelope: true,
	}, { uid: true });

	return messages.map((message) => ({
		uid: message.uid,
		isSeen: message.flags?.has('\\Seen') ?? false,
		messageId: message.envelope?.messageId ?? `<imap-${folder.uid_validity}-${message.uid}@${host}>`,
	}));
};

const loadStoredMail = async (admin: SupabaseAdmin, mailboxId: number, messageIds: string[]): Promise<StoredMail[]> => {
	const stored: StoredMail[] = [];

	for (const chunk of toChunks(messageIds)) {
		const { data, error } = await admin
			.from('mail_messages')
			.select(STORED_MAIL_COLUMNS)
			.eq('mailbox_id', mailboxId)
			.in('message_id', chunk)
			.returns<StoredMail[]>();

		if (error) {
			throw error;
		}

		stored.push(...data);
	}

	return stored;
};

const updateMail = async (admin: SupabaseAdmin, ids: number[], change: Record<string, unknown>) => {
	if (ids.length === 0) {
		return;
	}

	const { error } = await admin.from('mail_messages').update(change).in('id', ids);

	if (error) {
		throw error;
	}
};

// The files of a parsed mail, each with where it is in the mail as IMAP numbers the parts ('2', or '1.2' inside another
// part). A picture shown inside the text of the mail is not a file of its own. A mail that is not multipart is one
// part, which IMAP numbers 1. Also what answers.ts reads from the copy of an answer in Sent.
export const findMailFiles = (parsed: Awaited<ReturnType<typeof simpleParser>>) => parsed.attachments
	.filter((attachment) => attachment.contentDisposition !== 'inline')
	.map((attachment) => ({
		attachment,
		part: attachment.partId ?? '1',
	}));

// The Content-ID a part's row keeps: only that of a part the stored HTML shows (<img src="cid:…">, `partIds`), so the
// dashboard knows it is a picture in the text and not a file; null for every other part, and for one longer than a
// header line.
const findShownPartId = (cid: string | undefined, partIds: Set<string>): string | null => {
	if (!cid || cid.length > MAX_CONTENT_ID_LENGTH || !partIds.has(cid)) {
		return null;
	}

	return cid;
};

// The pictures shown inside the text of a parsed mail: the parts findMailFiles leaves out (inline) that its stored HTML
// shows. Each gets a row of its own, so the dashboard fetches it from the mailbox like a file; a picture the HTML does
// not show stays out, as before.
const findMailPictures = (parsed: Awaited<ReturnType<typeof simpleParser>>, partIds: Set<string>) => {
	const pictures = parsed.attachments.filter((attachment) => attachment.contentDisposition === 'inline'
		&& findShownPartId(attachment.cid, partIds) !== null);

	return pictures.map((attachment) => ({
		attachment,
		part: attachment.partId ?? '1',
	}));
};

// The text of a parsed mail. A mail written as HTML only (some mail apps send a reply that way) has no text part, and
// mailparser then gives no text when the HTML is inside a multipart mail; its HTML is turned into text the way
// mailparser does it for a mail that is only HTML.
const getMailText = (parsed: Awaited<ReturnType<typeof simpleParser>>): string => {
	if (parsed.text) {
		return parsed.text;
	}

	return typeof parsed.html === 'string' ? htmlToText(parsed.html) : '';
};

// Stores one new mail from the inbox where it is on the server, with its text and its cleaned HTML, then a row for each
// file that came with it and each picture its HTML shows; a part the HTML shows keeps its Content-ID. A mail read in
// webmail before it got here comes in read. A delivery report about one of the mailbox's answers marks that answer
// instead (deliveryReports.ts), and stays only on the server.
const storeMail = async (admin: SupabaseAdmin, mailbox: Mailbox, folder: MailFolder, mail: ListedMail, source: Buffer) => {
	// keepCidLinks: mailparser would otherwise write every picture of the HTML into it as data:, which makes the HTML too
	// long for the table; the picture stays a part of the mail, fetched by its Content-ID.
	const parsed = await simpleParser(source, { keepCidLinks: true });

	if (await reportDelivery(admin, mailbox.id, parsed, source)) {
		return;
	}

	const { html, partIds } = cleanIncomingHtml(parsed.html);
	const sender = parsed.from?.value[0];
	// The Cc line, which may be one list or several: each address once, in lower case.
	const ccLists = [parsed.cc ?? []].flat();
	const ccAddresses = ccLists.flatMap((list) => list.value).map((address) => address.address?.toLowerCase());
	const keptCcAddresses = [...new Set(ccAddresses.filter((address): address is string => Boolean(address)))].slice(0, MAX_CC_ADDRESSES);
	const references = typeof parsed.references === 'string' ? [parsed.references] : parsed.references ?? [];
	const keptReferences = references.filter((reference) => reference.length <= MAX_HEADER_LENGTH);
	const { data: stored, error } = await admin
		.from('mail_messages')
		.upsert({
			direction: 'in',
			mailbox_id: mailbox.id,
			folder_id: folder.id,
			imap_uid: mail.uid,
			message_id: mail.messageId,
			is_seen_on_server: mail.isSeen,
			read_at: mail.isSeen ? new Date().toISOString() : null,
			from_address: sender?.address ?? 'onbekend@onbekend',
			from_name: sender?.name ? sender.name.slice(0, MAX_NAME_LENGTH) : null,
			to_address: mailbox.address,
			cc_addresses: keptCcAddresses,
			subject: (parsed.subject ?? '').slice(0, MAX_SUBJECT_LENGTH),
			body: getMailText(parsed).slice(0, MAX_BODY_LENGTH),
			html,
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

	const parts = [...findMailFiles(parsed), ...findMailPictures(parsed, partIds)];

	if (!stored || parts.length === 0) {
		return;
	}

	const { error: rowError } = await admin.from('mail_attachments').insert(parts.map(({ attachment, part }, index) => ({
		mail_message_id: stored.id,
		file_name: (attachment.filename ?? `bijlage-${index + 1}`).slice(0, 300),
		content_type: attachment.contentType.slice(0, 200),
		size_bytes: attachment.size,
		part,
		content_id: findShownPartId(attachment.cid, partIds),
	})));

	if (rowError) {
		throw rowError;
	}
};

// What a run does with a stored mail found at a new place. Anyone can send a mail with the Message-ID of another (the
// ID of an answer is in every reply to it), so a stored mail only moves when the move is believable: it has no place
// yet, or its old folder was listed this run without it. When its old folder was listed with it, in another folder,
// it may be on its way, moved in webmail after the list: the run waits, and reads it again next time. Otherwise the
// mail is still in its place and the new one is a second mail with a known Message-ID, left alone as a mail delivered
// twice is. An answer only lives in Sent, and a mail that came in never does.
const judgeMove = (stored: StoredMail, folder: MailFolder, lists: FolderLists): 'move' | 'wait' | 'ignore' => {
	if ((stored.direction === 'out') !== (folder.role === 'sent')) {
		return 'ignore';
	}

	if (stored.folder_id === null || stored.imap_uid === null) {
		return 'move';
	}

	const oldList = lists.get(stored.folder_id);

	// Its folder did not change since the last run, so the mail is still there.
	if (!oldList) {
		return 'ignore';
	}

	const isStillThere = oldList.uidSet.has(stored.imap_uid) || stored.imap_uid > oldList.upTo;

	if (!isStillThere) {
		return 'move';
	}

	return stored.folder_id === folder.id ? 'ignore' : 'wait';
};

// Puts a stored mail at the place it has now on the server. A mail that came in and moved into or out of Archive says
// whether its conversation is archived (true) or not (false); the last such move of a run wins.
const relocateMail = async (admin: SupabaseAdmin, stored: StoredMail, folder: MailFolder, mail: ListedMail, folders: MailFolders, archiveMoves: Map<number, boolean>) => {
	if (stored.folder_id === folder.id && stored.imap_uid === mail.uid) {
		return;
	}

	await updateMail(admin, [stored.id], {
		folder_id: folder.id,
		imap_uid: mail.uid,
	});

	const wasInArchive = stored.folder_id === folders.archive.id;
	const isInArchive = folder.id === folders.archive.id;

	if (stored.direction === 'in' && wasInArchive !== isInArchive) {
		archiveMoves.set(stored.conversation_id, isInArchive);
	}
};

// A folder no run brought in completely yet (it has no stored HIGHESTMODSEQ: read for the first time, or rebuilt by the
// server) is listed whole, so every mail the dashboard knows in it gets its place: one moved to Archive in webmail
// before, one the deployed mail-sync fetched, one whose UID a rebuild emptied. Nothing new comes in this way; a run
// that stops before the end lists it whole again.
const findStoredMail = async (admin: SupabaseAdmin, client: ImapFlow, mailbox: Mailbox, folder: MailFolder, folders: MailFolders, host: string, lists: FolderLists, archiveMoves: Map<number, boolean>) => {
	const listed = await listMail(client, folder, '1:*', host);
	const stored = await loadStoredMail(admin, mailbox.id, listed.map((mail) => mail.messageId));

	for (const mail of listed) {
		const match = stored.find((row) => row.message_id === mail.messageId);

		if (match && judgeMove(match, folder, lists) === 'move') {
			await relocateMail(admin, match, folder, mail, folders, archiveMoves);
		}
	}
};

// The new UIDs of one folder since the last run. A stored mail among them moves to its new place when the move is
// believable (judgeMove); only the inbox brings in mail the dashboard does not know, at most BATCH_SIZE a run. Returns
// how many it fetched, and how far it read: just before the first mail it left for the next run.
const readNewMail = async (admin: SupabaseAdmin, client: ImapFlow, mailbox: Mailbox, folder: MailFolder, folders: MailFolders, host: string, lists: FolderLists, archiveMoves: Map<number, boolean>) => {
	if (folder.last_uid === null) {
		throw new Error(`${folder.path} has no starting point`);
	}

	if (folder.highest_modseq === null) {
		await findStoredMail(admin, client, mailbox, folder, folders, host, lists, archiveMoves);
	}

	const lastUid = folder.last_uid;
	// "N:*" also returns the newest mail when nothing is above N, so the UIDs are checked again.
	const listed = (await listMail(client, folder, `${lastUid + 1}:*`, host))
		.filter((mail) => mail.uid > lastUid)
		.toSorted((first, second) => first.uid - second.uid);
	const stored = await loadStoredMail(admin, mailbox.id, listed.map((mail) => mail.messageId));
	let fetched = 0;
	let readUpTo = lastUid;
	let isHeldBack = false;

	for (const mail of listed) {
		const match = stored.find((row) => row.message_id === mail.messageId);
		const move = match ? judgeMove(match, folder, lists) : undefined;

		if (match && move === 'move') {
			await relocateMail(admin, match, folder, mail, folders, archiveMoves);
		} else if (move === 'wait' || (!match && folder.role === 'inbox' && fetched >= BATCH_SIZE)) {
			isHeldBack = true;
		} else if (!match && folder.role === 'inbox') {
			const message = await client.fetchOne(String(mail.uid), { source: true }, { uid: true });

			if (message && message.source) {
				await storeMail(admin, mailbox, folder, mail, message.source);
				fetched += 1;
			}
		}

		if (!isHeldBack) {
			readUpTo = mail.uid;
		}
	}

	return {
		fetched,
		readUpTo,
	};
};

// Read and unread as the server changed them since the last run (CONDSTORE: only the mails whose flags changed; the
// whole folder the first time). The base is what the server had at the last run: a mail whose \Seen differs from it
// was changed on the server, and the dashboard follows. The first time there is no base yet: read on either side
// counts as read, and pushing does the rest.
const readServerFlags = async (admin: SupabaseAdmin, client: ImapFlow, folder: MailFolder) => {
	const changedSince = folder.highest_modseq === null ? undefined : BigInt(folder.highest_modseq);
	const messages = await client.fetchAll('1:*', {
		uid: true,
		flags: true,
	}, {
		uid: true,
		changedSince,
	});

	for (const chunk of toChunks(messages)) {
		const { data, error } = await admin
			.from('mail_messages')
			.select(STORED_MAIL_COLUMNS)
			.eq('folder_id', folder.id)
			.in('imap_uid', chunk.map((message) => message.uid))
			.returns<StoredMail[]>();

		if (error) {
			throw error;
		}

		const toRead: number[] = [];
		const toSeen: number[] = [];
		const toUnread: number[] = [];
		const toUnseen: number[] = [];

		for (const stored of data) {
			const isSeen = chunk.find((message) => message.uid === stored.imap_uid)?.flags?.has('\\Seen') ?? false;

			if (stored.is_seen_on_server === isSeen) {
				continue;
			}

			if (isSeen) {
				(stored.read_at === null ? toRead : toSeen).push(stored.id);
			} else {
				(stored.is_seen_on_server === true ? toUnread : toUnseen).push(stored.id);
			}
		}

		await updateMail(admin, toRead, {
			is_seen_on_server: true,
			read_at: new Date().toISOString(),
		});
		await updateMail(admin, toSeen, { is_seen_on_server: true });
		await updateMail(admin, toUnread, {
			is_seen_on_server: false,
			read_at: null,
		});
		await updateMail(admin, toUnseen, { is_seen_on_server: false });
	}
};

// The mails a folder no longer held when it was listed (deleted, or moved to a folder mail-sync does not follow) leave
// the dashboard, with a conversation that lost its last mail that came in (remove_vanished_mail). The whole list goes
// to the database in one call, so no row limit can cut it short.
const removeVanishedMail = async (admin: SupabaseAdmin, folder: MailFolder, list: FolderList) => {
	const { error } = await admin.rpc('remove_vanished_mail', {
		target_folder_id: folder.id,
		kept_uids: list.uids,
		listed_up_to: list.upTo,
	});

	if (error) {
		throw error;
	}
};

// Every UID a changed folder holds now, before anything else is read, with the highest UID that list can hold.
const listFolder = async (client: ImapFlow, changed: ChangedFolder): Promise<FolderList> => {
	const uids = await client.search({ all: true }, { uid: true });

	// Without a list nothing is removed: an empty answer would otherwise look like an empty folder.
	if (!Array.isArray(uids)) {
		throw new Error(`The mail server gave no list of the mail in ${changed.folder.path}`);
	}

	return {
		uids,
		uidSet: new Set(uids),
		upTo: changed.status.uidNext - 1,
	};
};

// The conversations whose mail the server moved into or out of Archive follow it: the server's folder wins this run,
// and pushing then brings the conversation's other mails along.
const followServerArchive = async (admin: SupabaseAdmin, archiveMoves: Map<number, boolean>) => {
	for (const [conversationId, isArchived] of archiveMoves) {
		const update = admin.from('mail_conversations');
		const { error } = isArchived
			? await update.update({ archived_at: new Date().toISOString() }).eq('id', conversationId).is('archived_at', null)
			: await update.update({ archived_at: null }).eq('id', conversationId);

		if (error) {
			throw error;
		}
	}
};

// Everything the server changed since the last run: first what each changed folder holds, then the new UIDs of all
// three folders (new mail and moves, also a move made while this run listed), then read and unread, then what left a
// folder, then the archiving that follows from moves. Returns how many new mails it fetched and how far each folder
// was read.
export const bringInServerChanges = async (admin: SupabaseAdmin, client: ImapFlow, mailbox: Mailbox, folders: MailFolders, changed: ChangedFolder[], host: string) => {
	const readUpTo = new Map<number, number>();
	const archiveMoves = new Map<number, boolean>();
	const lists: FolderLists = new Map();
	let fetched = 0;

	if (changed.length === 0) {
		return {
			fetched,
			readUpTo,
		};
	}

	for (const item of changed) {
		lists.set(item.folder.id, await withFolder(client, item.folder.path, { readOnly: true }, () => listFolder(client, item)));
	}

	for (const folder of [folders.inbox, folders.archive, folders.sent]) {
		const result = await withFolder(client, folder.path, { readOnly: true }, () => readNewMail(admin, client, mailbox, folder, folders, host, lists, archiveMoves));

		fetched += result.fetched;
		readUpTo.set(folder.id, result.readUpTo);
	}

	for (const { folder } of changed) {
		if (folder.role !== 'sent') {
			await withFolder(client, folder.path, { readOnly: true }, () => readServerFlags(admin, client, folder));
		}

		const list = lists.get(folder.id);

		if (list) {
			await removeVanishedMail(admin, folder, list);
		}
	}

	await followServerArchive(admin, archiveMoves);

	return {
		fetched,
		readUpTo,
	};
};
