// What: the team's answers: sending the ones written in "Berichten" over SMTP, and putting each sent answer in the
// mailbox's Sent folder (IMAP APPEND), as any mail client does. Every answer opens with the line above which a reply
// is typed, so the dashboard shows its reply as a chat. An answer with formatting or a
// closing goes out as text and as HTML: the answer with its bold, italic and links, the closing, and under it a picture
// with DAC's leaves and name on yellow; one with neither as text only. Its files go along as attachments, from the Storage bucket mail-answer-files, until the answer
// is in Sent: from then on each file is a part of the mail there, which mail-attachment opens like the file of any mail,
// and it leaves the bucket.
// Why: an answer must be in the mailbox too, so webmail shows the whole conversation. Its Message-ID and date are fixed
// before it is sent, and the mail is built from the stored row both times, so what lands in Sent is the mail that
// went out, also when a later run puts in Sent an answer an earlier run sent. The answer's HTML and its closing come
// from the browser, so they are cleaned here again before they go out under DAC's name.
// Use: const { sent, failed } = await sendWaitingAnswers(admin, mailbox.id, settings);
// const appended = await copyAnswersToSent(admin, client, mailbox.id, folders.sent, settings.user);
// await moveSentAnswerFiles(admin, mailbox.id, settings.user);

import { Buffer } from 'node:buffer';

import type { ImapFlow } from 'npm:imapflow@2.10.0';
import { simpleParser } from 'npm:mailparser@3.14.1';
import nodemailer from 'npm:nodemailer@10.3.1';
import MailComposer from 'npm:nodemailer@10.3.1/lib/mail-composer';
import sanitizeHtml from 'npm:sanitize-html@2.18.2';

import type { MailSettings } from '../_shared/mailServer.ts';
import type { MailFolder, SupabaseAdmin } from './folders.ts';
import { MAIL_BANNER_HEIGHT, MAIL_BANNER_PNG, MAIL_BANNER_WIDTH } from './mailBanner.ts';
import { findMailFiles } from './serverChanges.ts';

// A file of an answer: in the bucket (storage_path) until the answer is in Sent.
type AnswerFile = {
	id: number;
	file_name: string;
	content_type: string;
	storage_path: string | null;
};

type Answer = {
	id: number;
	to_address: string;
	subject: string;
	// The answer as plain text.
	body: string;
	// The answer with its formatting, a little HTML; null for an answer of plain text.
	html: string | null;
	// The closing as it went out, a little HTML with the name filled in; null for none.
	closing: string | null;
	in_reply_to: string | null;
	reference_ids: string[];
	message_id: string | null;
	sent_or_received_at: string;
	files: AnswerFile[];
};

const ANSWER_COLUMNS = 'id, to_address, subject, body, html, closing, in_reply_to, reference_ids, message_id, sent_or_received_at, files:mail_attachments (id, file_name, content_type, storage_path)';

// The private bucket that holds the files of the answers not in Sent yet.
const ANSWER_FILES_BUCKET = 'mail-answer-files';

// How many answers one run sends, and puts in Sent, per mailbox; the rest follows a minute later.
const BATCH_SIZE = 25;

// The Content-ID of the picture with DAC's name inside the mail, and the picture under the closing that points at it,
// at half its pixels so it stays sharp on a sharp screen.
const BANNER_CID = 'dutch-anime-community@dutchanimecommunity.nl';
const BANNER_HTML = `<p><img src="cid:${BANNER_CID}" alt="Dutch Anime Community" width="${MAIL_BANNER_WIDTH}" height="${MAIL_BANNER_HEIGHT}"></p>`;
// The line above which a reply is typed: the dashboard cuts a reply there (REPLY_MARKER in
// src/lib/messages/replyMarker.ts, which this must equal). In the HTML small and grey, so it reads as a hint and not as
// part of the answer.
const REPLY_MARKER = '##- Typ je antwoord boven deze regel -##';
const MARKER_HTML = `<p style="color:#8a8a8a;font-size:12px;margin:0 0 16px">${REPLY_MARKER}</p>`;
const MARKER_TEXT = `${REPLY_MARKER}\n\n`;

// What an answer and its closing may hold in the mail: lines, bold, italic, and links to a web page over https or an
// e-mail address, the same as their fields in the dashboard let through. A link to any other address keeps its words
// without the link; anything else goes.
const MAIL_TAGS = ['p', 'br', 'strong', 'em', 'b', 'i', 'a'];
const LINK_PATTERN = /^(?:https:|mailto:)/i;

// An answer or a closing as HTML that is safe to send: only the tags above, and only an href of LINK_PATTERN.
// sanitize-html lets a relative address ("/agenda") through, which leads nowhere in a mail, so a link without an allowed
// address loses it.
const cleanMailHtml = (html: string): string => sanitizeHtml(html, {
	allowedTags: MAIL_TAGS,
	allowedAttributes: { a: ['href'] },
	allowedSchemes: ['https', 'mailto'],
	allowProtocolRelative: false,
	transformTags: {
		a: (tagName: string, attribs: Record<string, string>) => ({
			tagName,
			attribs: LINK_PATTERN.test(attribs.href ?? '') ? { href: attribs.href } : {},
		}),
	},
});

// The closing as plain text for the text part: a line per line, without its tags. With no tags allowed, sanitize-html
// gives the text with only &, < and > written as entities, which are put back.
const closingToText = (closing: string): string => {
	const text = sanitizeHtml(closing.replace(/<br\s*\/?>|<\/p>/gi, '\n'), {
		allowedTags: [],
		allowedAttributes: {},
	});
	const decodedText = text.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
	const lines = decodedText.split('\n').map((line) => line.trim());

	return lines.filter(Boolean).join('\n');
};

// Text as HTML that shows it as typed, with &, <, > and " as text: a paragraph per blank line, a line break per line.
const textToHtml = (text: string): string => {
	const escapedText = text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
	const paragraphs = escapedText.split(/\n{2,}/);

	return paragraphs.map((paragraph) => `<p>${paragraph.replaceAll('\n', '<br>')}</p>`).join('');
};

// One file of an answer as an attachment of its mail. Always as a file of its own (a mail as a file, message/rfc822,
// would otherwise go inside the text), so the parts of the copy in Sent are found again.
const toMailFile = (file: AnswerFile, content: Buffer) => ({
	filename: file.file_name,
	content,
	contentType: file.content_type,
	contentDisposition: 'attachment' as const,
});

// The files of an answer, oldest first, as attachments of its mail: each downloaded from the bucket. A file that is not
// in the bucket any more cannot go along, so the answer does not go out without it.
const loadAnswerFiles = async (admin: SupabaseAdmin, answer: Answer) => {
	const files = answer.files.toSorted((first, second) => first.id - second.id);
	const attachments = [];

	for (const file of files) {
		if (!file.storage_path) {
			throw new Error(`File ${file.id} of answer ${answer.id} is not in the bucket`);
		}

		const { data, error } = await admin.storage.from(ANSWER_FILES_BUCKET).download(file.storage_path);

		if (error) {
			throw error;
		}

		attachments.push(toMailFile(file, Buffer.from(await data.arrayBuffer())));
	}

	return attachments;
};

// The whole mail of an answer, with the files given, each part opening with the line above which a reply is typed. An
// answer of plain text without a closing is text only; otherwise a text part (the answer, a blank line, the closing)
// and an HTML part (the answer with its formatting, or its text as HTML; the cleaned closing and the picture with DAC's
// name, which travels inside the mail). Its files go along as attachments either way.
const composeAnswer = (answer: Answer, from: string, files: ReturnType<typeof toMailFile>[]): Promise<Buffer> => {
	const headers = {
		from: `Dutch Anime Community <${from}>`,
		to: answer.to_address,
		subject: answer.subject,
		inReplyTo: answer.in_reply_to ?? undefined,
		references: answer.reference_ids.length > 0 ? answer.reference_ids : undefined,
		messageId: answer.message_id ?? undefined,
		date: new Date(answer.sent_or_received_at),
	};

	if (!answer.html && !answer.closing) {
		return new MailComposer({
			...headers,
			text: `${MARKER_TEXT}${answer.body}`,
			attachments: files,
		}).compile().build();
	}

	const answerHtml = answer.html ? cleanMailHtml(answer.html) : textToHtml(answer.body);

	if (!answer.closing) {
		return new MailComposer({
			...headers,
			text: `${MARKER_TEXT}${answer.body}`,
			html: `<!DOCTYPE html><html><body>${MARKER_HTML}${answerHtml}</body></html>`,
			attachments: files,
		}).compile().build();
	}

	return new MailComposer({
		...headers,
		text: `${MARKER_TEXT}${answer.body}\n\n${closingToText(answer.closing)}`,
		html: `<!DOCTYPE html><html><body>${MARKER_HTML}${answerHtml}${cleanMailHtml(answer.closing)}${BANNER_HTML}</body></html>`,
		attachments: [
			{
				filename: 'dutch-anime-community.png',
				content: MAIL_BANNER_PNG,
				encoding: 'base64',
				cid: BANNER_CID,
			},
			...files,
		],
	}).compile().build();
};

// The whole mail of an answer as it goes out and as it is kept in Sent, its files downloaded from the bucket.
const buildAnswer = async (admin: SupabaseAdmin, answer: Answer, from: string): Promise<Buffer> => composeAnswer(answer, from, await loadAnswerFiles(admin, answer));

// Where each file of an answer is in its mail, as IMAP numbers the parts, oldest file first. The mail is built again
// with a byte in place of each file: where a part sits depends on the parts before it, never on their bytes, so this
// also works for a file that already left the bucket. The picture with DAC's name is inside the text, not a file.
const findAnswerFileParts = async (answer: Answer, from: string): Promise<string[]> => {
	const files = answer.files.toSorted((first, second) => first.id - second.id);
	const standIns = files.map((file) => toMailFile(file, Buffer.from([0])));
	const mailFiles = findMailFiles(await simpleParser(await composeAnswer(answer, from, standIns)));

	if (mailFiles.length !== files.length) {
		throw new Error(`The mail of answer ${answer.id} holds ${mailFiles.length} files, not ${files.length}`);
	}

	return mailFiles.map((mailFile) => mailFile.part);
};

// Gives an answer its own Message-ID and stores it before it is sent, so a run that stops halfway still knows it.
const fixMessageId = async (admin: SupabaseAdmin, answer: Answer, from: string): Promise<Answer & { message_id: string }> => {
	if (answer.message_id) {
		return {
			...answer,
			message_id: answer.message_id,
		};
	}

	const messageId = `<${crypto.randomUUID()}@${from.split('@')[1]}>`;
	const { error } = await admin.from('mail_messages').update({ message_id: messageId }).eq('id', answer.id);

	if (error) {
		throw error;
	}

	return {
		...answer,
		message_id: messageId,
	};
};

// Sends the waiting answers of one mailbox. One that SMTP refuses gets its error in send_error and is not tried again,
// so the dashboard can show that it did not go out.
export const sendWaitingAnswers = async (admin: SupabaseAdmin, mailboxId: number, settings: MailSettings) => {
	const { data, error } = await admin
		.from('mail_messages')
		.select(ANSWER_COLUMNS)
		.eq('mailbox_id', mailboxId)
		.eq('direction', 'out')
		.is('sent_at', null)
		.is('send_error', null)
		.order('created_at')
		.limit(BATCH_SIZE)
		.returns<Answer[]>();

	if (error) {
		throw error;
	}

	if (data.length === 0) {
		return {
			sent: 0,
			failed: 0,
		};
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

	try {
		// Signs in before the first answer: a refused sign-in pauses the mailbox and leaves its answers waiting, instead
		// of marking each of them as not sent.
		await transport.verify();

		for (const waiting of data) {
			const answer = await fixMessageId(admin, waiting, settings.user);

			try {
				await transport.sendMail({
					envelope: {
						from: settings.user,
						to: [answer.to_address],
					},
					raw: await buildAnswer(admin, answer, settings.user),
				});
				const { error: updateError } = await admin
					.from('mail_messages')
					.update({ sent_at: new Date().toISOString() })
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
	} finally {
		transport.close();
	}

	return {
		sent,
		failed,
	};
};

// Puts every sent answer that is not in Sent yet there, read, under the date it was written, and stores its place; its
// files are from then on parts of that copy. Answers sent before mail-sync kept them in Sent never go there
// (has_no_sent_copy). Returns how many it put there.
export const copyAnswersToSent = async (admin: SupabaseAdmin, client: ImapFlow, mailboxId: number, sentFolder: MailFolder, from: string): Promise<number> => {
	const { data, error } = await admin
		.from('mail_messages')
		.select(ANSWER_COLUMNS)
		.eq('mailbox_id', mailboxId)
		.eq('direction', 'out')
		.not('sent_at', 'is', null)
		.is('folder_id', null)
		.eq('has_no_sent_copy', false)
		.order('sent_at')
		.limit(BATCH_SIZE)
		.returns<Answer[]>();

	if (error) {
		throw error;
	}

	for (const waiting of data) {
		const answer = await fixMessageId(admin, waiting, from);
		const result = await client.append(sentFolder.path, await buildAnswer(admin, answer, from), ['\\Seen'], new Date(answer.sent_or_received_at));

		// UIDPLUS gives the answer's UID in Sent; mail-sync checks the server offers it before a run.
		if (!result || result.uid === undefined) {
			throw new Error(`The mail server gave no UID for the answer put in ${sentFolder.path}`);
		}

		const { error: updateError } = await admin
			.from('mail_messages')
			.update({
				folder_id: sentFolder.id,
				imap_uid: result.uid,
			})
			.eq('id', answer.id);

		if (updateError) {
			throw updateError;
		}
	}

	return data.length;
};

// Every answer in Sent with a file still in the bucket: each such file becomes the part of the copy in Sent that holds
// it, so mail-attachment opens it from the mailbox like the file of any mail, and it leaves the bucket. A pass of its
// own after copyAnswersToSent, so a run that stops between the copy and this is picked up by the next one. A file whose
// removal failed has no row any more, and the nightly clean-up removes it (list_expired_files).
export const moveSentAnswerFiles = async (admin: SupabaseAdmin, mailboxId: number, from: string) => {
	const { data, error } = await admin
		.from('mail_messages')
		.select(`${ANSWER_COLUMNS}, waiting:mail_attachments!inner (id)`)
		.eq('mailbox_id', mailboxId)
		.eq('direction', 'out')
		.not('folder_id', 'is', null)
		.not('waiting.storage_path', 'is', null)
		.limit(BATCH_SIZE)
		.returns<Answer[]>();

	if (error) {
		throw error;
	}

	for (const answer of data) {
		const files = answer.files.toSorted((first, second) => first.id - second.id);
		const parts = await findAnswerFileParts(answer, from);
		const paths: string[] = [];

		for (const [index, file] of files.entries()) {
			if (!file.storage_path) {
				continue;
			}

			const { error: updateError } = await admin
				.from('mail_attachments')
				.update({
					part: parts[index],
					storage_path: null,
				})
				.eq('id', file.id);

			if (updateError) {
				throw updateError;
			}

			paths.push(file.storage_path);
		}

		const { error: removeError } = await admin.storage.from(ANSWER_FILES_BUCKET).remove(paths);

		if (removeError) {
			throw removeError;
		}
	}
};
