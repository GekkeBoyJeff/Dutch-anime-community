// One mail that came in, stored: its text, its HTML cleaned to what the dashboard may show, and a row for each of its
// files and each picture its HTML shows.

import type { Buffer } from 'node:buffer';

import { htmlToText } from 'npm:html-to-text@9.0.5';
import { simpleParser } from 'npm:mailparser@3.14.1';
import sanitizeHtml from 'npm:sanitize-html@2.18.2';

import { MAX_WEB_PICTURES, WEB_PREFIX } from '../_shared/webPictures.ts';
import { reportDelivery } from './deliveryReports.ts';
import type { ParsedMail } from './deliveryReports.ts';
import type { Mailbox, MailFolder, SupabaseAdmin } from './folders.ts';

// One mail as a folder lists it: its UID, whether it is read, and its Message-ID.
export type ListedMail = {
	uid: number;
	isSeen: boolean;
	messageId: string;
};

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

// The files of a parsed mail, each with where it is in the mail as IMAP numbers the parts ('2', or '1.2' inside another
// part). A picture shown inside the text of the mail is not a file of its own. A mail that is not multipart is one
// part, which IMAP numbers 1. Also what answers.ts reads from the copy of an answer in Sent.
export const findMailFiles = (parsed: ParsedMail) => parsed.attachments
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
const findMailPictures = (parsed: ParsedMail, partIds: Set<string>) => {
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
const getMailText = (parsed: ParsedMail): string => {
	if (parsed.text) {
		return parsed.text;
	}

	return typeof parsed.html === 'string' ? htmlToText(parsed.html) : '';
};

// Stores one new mail from the inbox where it is on the server, with its text and its cleaned HTML, then a row for each
// file that came with it and each picture its HTML shows; a part the HTML shows keeps its Content-ID. A mail read in
// webmail before it got here comes in read. A delivery report about one of the mailbox's answers marks that answer
// instead (deliveryReports.ts), and stays only on the server.
export const storeMail = async (admin: SupabaseAdmin, mailbox: Mailbox, folder: MailFolder, mail: ListedMail, source: Buffer) => {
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
