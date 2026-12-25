// What "Formulieren" and "Mail" both do with an open form or conversation: answering it with formatting and files,
// sending a refused answer again, putting it in the archive or back, marking it unread, showing a mail in the conversation,
// an answer with who wrote it and its files, and who it is with, found by their mail address. Whoever may read the form or
// conversation may do this (RLS on form_messages, mail_conversations and mail_messages; reply_to_message(),
// resend_answer(), list_answer_writers() and find_message_senders() check the same). The files of an answer wait in
// the private Storage bucket mail-answer-files, in a folder of the member who answers, until mail-sync has sent the
// answer and put it in Sent.

import type { QueryData } from '@supabase/supabase-js';

import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import { buildDossierUrl } from '@/lib/urls/buildMemberUrls';
import { formatMailboxName } from '@/modules/messages/lib/describeMailbox';
import { toPlainText } from '@/modules/messages/lib/formatMessageText';
import { cutQuotedHtml, cutQuotedReply } from '@/modules/messages/lib/replyMarker';
import type { Fact } from '@/types/shapeNames';
import type { AvatarProps } from '@/types/shapes';

// What MailHtml shows of a mail that came in with HTML; toReceivedMailItem makes it.
export type MailHtmlProps = {
	// The mail's row, which mail-image checks the member may read before it fetches a picture from the web.
	mailId: number;
	// The mail's HTML as mail-sync cleaned and stored it, without the quote of an earlier mail (cutQuotedHtml).
	html: string;
	// The parts of the mail its HTML shows as pictures (cid:), fetched from the mailbox like its files.
	pictures: ConversationAttachment[];
};

// What a menu item does.
export type MessageChange = 'archive' | 'unarchive' | 'unread';

// What an answer, unread or the archive is for: a form, or a mail conversation.
export type MessageTarget = {
	kind: 'form' | 'conversation';
	id: number;
};

// The change, the form or conversation it is for, and its subject, which the toast after archiving names.
type MessageChangeRequest = {
	change: MessageChange;
	target: MessageTarget;
	title: string;
};

// A mail as "Versturen" stores it, an answer or a new mail: who it goes to, its text with its formatting, the closing
// under it as it goes out (the name filled in) or null for none, and the files chosen for it.
export type MessageDraft = {
	to: string;
	cc: string[];
	bcc: string[];
	// Empty for an answer, which keeps the subject of its conversation.
	subject: string;
	html: string;
	closing: string | null;
	files: File[];
};

// An answer as the field sends it. The files go into the folder of the member who answers.
type NewReply = {
	target: MessageTarget;
	ownMemberId: number;
	draft: MessageDraft;
};

// The private bucket that holds the files of an answer until mail-sync has put it in Sent. Every upload and download
// names it through this one constant, because storage.from() does not check the name.
export const ANSWER_FILES_BUCKET = 'mail-answer-files' as const;

// The columns an answer needs.
const ANSWER_COLUMNS = 'id, body, html, closing, created_at, sent_at, send_error, delivery_problem, delivery_note, sent_by';

// The columns of every mail in a conversation: what an answer needs, who it came from and went to with its copies, and
// for a mail that came in when, its HTML, and its files and the pictures in its text; an answer has files too, which
// wait in the bucket (storage_path) until it is in Sent. Both loaders nest them under mail_messages.
export const CONVERSATION_MAIL_COLUMNS = `${ANSWER_COLUMNS}, direction, from_address, from_name, to_address, cc_addresses, sent_or_received_at, attachments:mail_attachments (id, file_name, content_type, size_bytes, storage_path, content_id)` as const;

const selectConversationMail = () => getSupabase().from('mail_messages').select(CONVERSATION_MAIL_COLUMNS);

// A mail of a conversation as both loaders select it.
export type ConversationMailRow = QueryData<ReturnType<typeof selectConversationMail>>[number];

// What the toast says once a change other than archiving is saved, and when a change was not saved.
const DONE_TEXTS: Record<'unarchive' | 'unread', string> = {
	unarchive: 'Terug in de inbox.',
	unread: 'Staat weer als ongelezen.',
};
const CHANGE_FAILURE = 'Dat lukte niet. Probeer het opnieuw.';

// The names of who wrote the answers, the signed-in member's own too, by member id, from list_answer_writers(): a holder
// or web developer may not read the members table. Empty when no answer has a writer any more, without asking.
export const loadAnswerWriters = async (answers: ConversationMailRow[]): Promise<Map<number, string>> => {
	const writerIds = new Set<number>();

	for (const answer of answers) {
		if (answer.sent_by !== null) {
			writerIds.add(answer.sent_by);
		}
	}

	if (writerIds.size === 0) {
		return new Map();
	}

	const { data } = await getSupabase().rpc('list_answer_writers', { member_ids: [...writerIds] }, { get: true }).throwOnError();

	return new Map(data.map((writer) => [writer.id, writer.name]));
};

// Who wrote an answer, on its mail and before its text in the list of "Mail": their name (loadAnswerWriters gives the
// names), the signed-in member's own too, or "DAC" when the answer has no writer any more.
export const findAnswerAuthor = (answer: ConversationMailRow, writers: Map<number, string>): string => {
	const writerName = answer.sent_by === null ? undefined : writers.get(answer.sent_by);

	return writerName ?? 'DAC';
};

// How far sending an answer of DAC got: it waits for mail-sync, went out, or was refused by the mail server; once out, a
// server further on may report that it could not deliver it yet, or at all.
export type ConversationAnswerState = 'waiting' | 'sent' | 'failed' | 'delayed' | 'undelivered';

// What a mail is: something they sent, or an answer of DAC and how far sending it got.
export type ConversationItemState = 'received' | ConversationAnswerState;

// How far sending an answer got: refused by the mail server, or once it went out, what a delivery report said about it
// (mail-sync stores that), or else whether it went out.
const getAnswerState = (answer: ConversationMailRow): ConversationItemState => {
	if (answer.send_error) {
		return 'failed';
	}

	if (answer.delivery_problem === 'failed') {
		return 'undelivered';
	}

	if (answer.delivery_problem === 'delayed') {
		return 'delayed';
	}

	return answer.sent_at ? 'sent' : 'waiting';
};

// A file that came with a mail or went with an answer. It stays in the mailbox, which the Edge Function mail-attachment
// fetches it from when it is opened (useOpenAttachment); the file of an answer that is not sent yet waits in the bucket
// mail-answer-files.
export type ConversationAttachment = {
	// The file's row, to open it from the mailbox.
	id: number;
	// Its name, as the link to open it.
	file_name: string;
	// What kind of file it is, as the mail gave it.
	content_type: string;
	// How large it is, shown under its name.
	size_bytes: number;
	// Where it is in the bucket while its answer is not in Sent yet; null for a file in the mailbox.
	storage_path: string | null;
	// The Content-ID the HTML of its mail points at to show it in the text (cid:); null for a file without one.
	content_id: string | null;
};

// What changed on the site since a form was filled in, and the way to the form as it is now: it moved to another page,
// its questions changed, or it left the site.
export type ConversationFormNotice = {
	text: string;
	// The way to the form now ("Naar /samenwerken"). Defaults to none: it is not on the site.
	action?: {
		value: string;
		url: string;
	};
};

// A form of the site as its card shows it.
export type ConversationForm = {
	// Its name ("Help mee").
	name: string;
	// The page it was filled in on ("/help-mee").
	page: string;
	// What changed on the site since. Defaults to none: the form stands as it was.
	notice?: ConversationFormNotice;
	// Its questions with their answers, in order, the message last.
	facts: Fact[];
};

// One mail of the conversation.
export type ConversationItem = {
	// Unique in the conversation.
	key: string;
	// The row of an answer, to send it again when the mail server refused it. Defaults to none: something they sent.
	answerId?: number;
	// Who wrote it: their name or address, the name of who in the team wrote an answer, or "DAC" when that is not known.
	author: string;
	// When it came in or was written, as ISO text.
	at: string;
	// The mailbox an answer went from, short ("info@"), which the reason of a refused answer names.
	from?: string;
	// The address it went to, on the line under its writer: of an answer who it is with, of a mail that came in DAC's
	// mailbox, which below the desktop width shows short ("aan info@").
	to?: string;
	// The addresses it went to as a copy (Cc), after that.
	cc?: string[];
	// What they or DAC wrote, as typed.
	text: string;
	// What DAC wrote with its bold, italic and links, shown in place of the text. Defaults to none: the text as typed.
	html?: string;
	// The closing under an answer, as it went out, a little HTML.
	closing?: string;
	// A mail that came in with HTML, shown as its sender made it in place of the text. Defaults to none: the text as
	// typed.
	mailHtml?: MailHtmlProps;
	// Something they sent sits on the left; an answer sits on the right and says how far sending got.
	state: ConversationItemState;
	// Why an answer was not delivered yet or at all, as the mail server said it, under the answer.
	stateReason?: string;
	// The form of the site it was sent with: it then shows as a card of its questions, the message as the last.
	// Defaults to none: a mail.
	form?: ConversationForm;
	// The files that came with a mail or went with an answer.
	attachments?: ConversationAttachment[];
};

// An answer of DAC as a mail of the conversation: who wrote it (loadAnswerWriters gives their names), the
// mailbox it went from, short ("info@"), where it went with its copies, its text with its formatting and its closing as
// they went out, its files, and how far sending got, with the mail server's reason when it was not delivered.
const toAnswerItem = (answer: ConversationMailRow, writers: Map<number, string>): ConversationItem => ({
	key: `answer-${answer.id}`,
	answerId: answer.id,
	author: findAnswerAuthor(answer, writers),
	at: answer.created_at,
	from: formatMailboxName(answer.from_address),
	to: answer.to_address,
	cc: answer.cc_addresses,
	text: answer.body,
	html: answer.html ?? undefined,
	closing: answer.closing ?? undefined,
	attachments: answer.attachments,
	state: getAnswerState(answer),
	stateReason: answer.delivery_note ?? undefined,
});

// Gmail writes "[image: foto.png]" in a mail's text where a picture stands; the picture itself shows in its HTML.
const IMAGE_NOTE = /\[image:[^\]]*\]/gi;

// A mail that came in as a mail of the conversation: who sent it, when, the address it came in at with its copies, what
// they wrote (without the quote of an earlier mail, so the conversation reads as a chat, and without the notes a mail app
// writes for its pictures), and the files that came with it. A mail with HTML shows that, with the pictures in its
// text: the parts with a Content-ID, which mail-sync keeps only for a part the HTML shows. Its text stays for a mail
// without HTML, and is the start on its line and in the list.
const toReceivedMailItem = (mail: ConversationMailRow): ConversationItem => {
	const pictures = mail.attachments.filter((attachment) => attachment.content_id !== null);
	const files = mail.attachments.filter((attachment) => attachment.content_id === null);

	return {
		key: `mail-${mail.id}`,
		author: mail.from_name ?? mail.from_address,
		at: mail.sent_or_received_at,
		to: mail.to_address,
		cc: mail.cc_addresses,
		text: cutQuotedReply(mail.body).replace(IMAGE_NOTE, ''),
		mailHtml: mail.html
			? {
				mailId: mail.id,
				html: cutQuotedHtml(mail.html),
				pictures,
			}
			: undefined,
		state: 'received',
		attachments: files,
	};
};

// The mails of a conversation, oldest first, as "Formulieren" and "Mail" show them.
export const sortConversationMails = <Mail extends ConversationMailRow>(mails: Mail[]): Mail[] => mails.toSorted((first, second) => first.sent_or_received_at.localeCompare(second.sent_or_received_at));

// A mail of a conversation as its item: an answer of DAC (toAnswerItem) or a mail that came in (toReceivedMailItem).
export const toConversationItem = (mail: ConversationMailRow, writers: Map<number, string>): ConversationItem => (
	mail.direction === 'out' ? toAnswerItem(mail, writers) : toReceivedMailItem(mail)
);

// The member whose site account has the mail address of who it is with.
export type ConversationMember = {
	// Their name in Leden, the heading of what the click on the address shows.
	name: string;
	// Their face. Defaults to none: the letters of their name.
	avatar?: AvatarProps;
	// Their dossier in Leden, for "Bekijk in Leden".
	url: string;
	// Their Discord handle, without "@".
	handle: string;
	// Since when they are a member, as ISO text.
	memberSince: string;
	// How often their card was scanned at the stand.
	standVisits: number;
};

// The members behind the addresses that wrote, each under the address as it was given, for the click on the address
// a conversation is with: their name in Leden, face, Discord handle, since when they are a member, how often their
// card was scanned, and their dossier. find_message_senders() finds the member whose site account has the address, and
// answers only for an address whose form or mail the signed-in member may read. No addresses, no call.
export const loadContactMembers = async (addresses: string[]): Promise<Map<string, ConversationMember>> => {
	const members = new Map<string, ConversationMember>();

	if (addresses.length === 0) {
		return members;
	}

	// A POST, although it only reads: the e-mail addresses of up to 300 conversations or 500 forms can make a URL longer
	// than about 8,000 characters, and an e-mail address may hold a comma or a brace.
	const { data } = await getSupabase().rpc('find_message_senders', { addresses: [...new Set(addresses)] }).throwOnError();

	for (const row of data) {
		members.set(row.address, {
			name: row.name,
			avatar: { src: row.avatar_url ?? undefined },
			url: buildDossierUrl(row.member_id),
			handle: row.handle,
			memberSince: row.member_since,
			standVisits: row.stand_visits,
		});
	}

	return members;
};

// A form keeps both on its own row. A conversation is in the archive on its own row, and unread while a mail that came
// in to it is.
const saveChange = ({ change, target }: MessageChangeRequest) => {
	const supabase = getSupabase();
	const archivedAt = change === 'archive' ? new Date().toISOString() : null;

	if (target.kind === 'form' && change === 'unread') {
		return supabase.from('form_messages').update({ read_at: null }).eq('id', target.id).throwOnError();
	}

	if (target.kind === 'form') {
		return supabase.from('form_messages').update({ archived_at: archivedAt }).eq('id', target.id).throwOnError();
	}

	if (change === 'unread') {
		return supabase.from('mail_messages').update({ read_at: null }).eq('conversation_id', target.id).eq('direction', 'in').throwOnError();
	}

	return supabase.from('mail_conversations').update({ archived_at: archivedAt }).eq('id', target.id).throwOnError();
};

// Puts a form or conversation in the archive, takes it back to the inbox, or marks it unread again: "Archiveren" or
// "Terug naar de inbox" beside the head of an open form or conversation, and its ⋯ menu. The toast after archiving
// names the subject and has "Ongedaan maken", which takes it back to the inbox.
export const useChangeMessage = () => {
	const undoArchive = useSave({
		save: saveChange,
		success: DONE_TEXTS.unarchive,
		failure: CHANGE_FAILURE,
		refresh: [['messages']],
	});

	return useSave({
		save: saveChange,
		success: (request) => {
			if (request.change !== 'archive') {
				return DONE_TEXTS[request.change];
			}

			return {
				title: `Gearchiveerd: ${request.title}`,
				onUndo: () => undoArchive.mutate({
					...request,
					change: 'unarchive',
				}),
			};
		},
		failure: CHANGE_FAILURE,
		refresh: [['messages']],
	});
};

// Uploads the files chosen for an answer into the member's own folder of the bucket, each under a random name with its
// extension, and returns where each one is with its own name, which the answer keeps. An upload of an answer that is
// then not stored goes with the nightly clean-up.
const uploadAnswerFiles = async (ownMemberId: number, files: File[]) => {
	const uploaded = [];

	for (const file of files) {
		const extension = file.name.includes('.') ? `.${file.name.split('.').pop()?.toLowerCase()}` : '';
		const path = `${ownMemberId}/${crypto.randomUUID()}${extension}`;

		await getSupabase()
			.storage
			.from(ANSWER_FILES_BUCKET)
			.throwOnError()
			.upload(path, file, { contentType: file.type || 'application/octet-stream' });
		uploaded.push({
			path,
			file_name: file.name,
		});
	}

	return uploaded;
};

// What reply_to_message() and send_new_mail() both take of a mail: who it goes to, its text as typed and with its
// formatting, its closing and its files, which are uploaded first.
export const buildMailArguments = async (ownMemberId: number, draft: MessageDraft) => ({
	to_address: draft.to,
	cc_addresses: draft.cc,
	bcc_addresses: draft.bcc,
	body: toPlainText(draft.html).trim(),
	html: draft.html,
	closing: draft.closing ?? undefined,
	files: await uploadAnswerFiles(ownMemberId, draft.files),
});

// Stores an answer through reply_to_message(): the answer field at the bottom of every open conversation. The database
// puts the answer in its conversation, from the conversation's mailbox (a form's from contact@), and marks what it
// answers read, and asks the Edge Function mail-sync to send it over SMTP at once, with its files, and the closing with
// the picture of DAC's name under it. The answer that says "Wordt verstuurd" is the only sign it worked.
export const useSendReply = () => useSave({
	save: async ({ target, ownMemberId, draft }: NewReply) => {
		const answer = await buildMailArguments(ownMemberId, draft);

		await getSupabase().rpc('reply_to_message', target.kind === 'form'
			? {
				...answer,
				form_message_id: target.id,
			}
			: {
				...answer,
				conversation_id: target.id,
			}).throwOnError();
	},
	failure: 'Niet verstuurd. Probeer het opnieuw.',
	refresh: [['messages']],
});

// Sends an answer the mail server refused again: "Opnieuw versturen" under it. resend_answer() clears its error, and
// asks mail-sync to send the same mail at once, under the same Message-ID and date; the answer then says "Wordt
// verstuurd" again, the only sign it worked.
export const useResendAnswer = () => useSave({
	save: (answerId: number) => getSupabase().rpc('resend_answer', { answer_id: answerId }).throwOnError(),
	failure: 'Opnieuw versturen lukte niet. Probeer het opnieuw.',
	refresh: [['messages']],
});
