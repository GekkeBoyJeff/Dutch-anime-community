// What: the team's answers: sending the ones written in "Berichten › Mail" over SMTP, and putting each sent answer in
// the mailbox's Sent folder (IMAP APPEND), as any mail client does.
// Why: an answer must be in the mailbox too, so webmail shows the whole conversation. Its Message-ID and date are fixed
// before it is sent, and the mail is built from the stored row both times, so what lands in Sent is the mail that
// went out, also when a later run puts in Sent an answer an earlier run sent.
// Use: const { sent, failed } = await sendWaitingAnswers(admin, mailbox.id, settings);
// const appended = await copyAnswersToSent(admin, client, mailbox.id, folders.sent, settings.user);

import type { Buffer } from 'node:buffer';

import type { ImapFlow } from 'npm:imapflow@2.10.0';
import nodemailer from 'npm:nodemailer@10.3.1';
import MailComposer from 'npm:nodemailer@10.3.1/lib/mail-composer';

import type { MailSettings } from '../_shared/mailServer.ts';
import type { MailFolder, SupabaseAdmin } from './folders.ts';

type Answer = {
	id: number;
	to_address: string;
	subject: string;
	body: string;
	in_reply_to: string | null;
	reference_ids: string[];
	message_id: string | null;
	sent_or_received_at: string;
};

const ANSWER_COLUMNS = 'id, to_address, subject, body, in_reply_to, reference_ids, message_id, sent_or_received_at';

// How many answers one run sends, and puts in Sent, per mailbox; the rest follows a minute later.
const BATCH_SIZE = 25;

// The whole mail of an answer as it goes out and as it is kept in Sent.
const buildAnswer = (answer: Answer & { message_id: string }, from: string): Promise<Buffer> => new MailComposer({
	from: `Dutch Anime Community <${from}>`,
	to: answer.to_address,
	subject: answer.subject,
	text: answer.body,
	inReplyTo: answer.in_reply_to ?? undefined,
	references: answer.reference_ids.length > 0 ? answer.reference_ids : undefined,
	messageId: answer.message_id,
	date: new Date(answer.sent_or_received_at),
}).compile().build();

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
					raw: await buildAnswer(answer, settings.user),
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

// Puts every sent answer that is not in Sent yet there, read, under the date it was written, and stores its place.
// Answers sent before mail-sync kept them in Sent never go there (has_no_sent_copy). Returns how many it put there.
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
		const result = await client.append(sentFolder.path, await buildAnswer(answer, from), ['\\Seen'], new Date(answer.sent_or_received_at));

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
