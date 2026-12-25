// What: recognises a delivery report (RFC 3464) that came back to a mailbox about one of DAC's answers, a mail the
// relay or the receiving server could not deliver yet ("delayed") or at all ("failed"), and marks that answer with it
// instead of storing the report as a mail.
// Why: an answer is "Verstuurd" once DAC's mail server took it; whether it arrived only shows when a server further on
// reports back, as a mail to the answer's sender, which is the mailbox itself. Stored as a mail, such a report would be
// a conversation of its own with "Mail Delivery System", while the answer still said "Verstuurd". A report about a mail
// the dashboard does not know (sent from webmail) is stored as any other mail. Anyone can send a mail that looks like
// a report, so one counts only when it returns the headers of the answer and names the address the answer went to.
// Use: if (await reportDelivery(admin, mailbox.id, parsed, source)) { return; }

import type { Buffer } from 'node:buffer';

import type { simpleParser } from 'npm:mailparser@3.14.1';

import type { SupabaseAdmin } from './folders.ts';

export type ParsedMail = Awaited<ReturnType<typeof simpleParser>>;

// What a delivery report says about the mail it is about.
type DeliveryReport = {
	// The Message-ID of the mail it is about.
	messageId: string;
	// The address it could not deliver to (its Final-Recipient).
	recipient: string;
	problem: 'delayed' | 'failed';
	// Why, as the server said it (its Diagnostic-Code, else its Status code); report_mail_delivery keeps the first 1000
	// characters.
	note: string | null;
};

// The parts that carry the headers of the mail a report is about: the whole mail, or only its headers.
const RETURNED_MAIL_TYPES = ['message/rfc822', 'text/rfc822-headers', 'message/rfc822-headers', 'message/global', 'message/global-headers'];

// A block of header lines as a map of lower-case field names to their values, folded lines unfolded.
const readFields = (block: string): Map<string, string> => {
	const fields = new Map<string, string>();
	const lines = block.replace(/\r?\n[ \t]+/g, ' ').split(/\r?\n/);

	for (const line of lines) {
		const match = line.match(/^([A-Za-z-]+):\s*(.*)$/);

		if (match && !fields.has(match[1].toLowerCase())) {
			fields.set(match[1].toLowerCase(), match[2].trim());
		}
	}

	return fields;
};

// The machine-readable part of a report (message/delivery-status), from the mail as it came in. mailparser joins that
// part to the text of the mail, so it is found here by the report's own boundary.
const findStatusPart = (source: Buffer, boundary: string): string | null => {
	const parts = source.toString('utf8').split(`--${boundary}`);

	for (const part of parts) {
		const [head, ...body] = part.split(/\r?\n\r?\n/);
		const type = readFields(head.trim()).get('content-type') ?? '';

		if (/^message\/(?:global-)?delivery-status\b/i.test(type)) {
			return body.join('\n\n');
		}
	}

	return null;
};

// The Message-ID of the mail a report is about, from the headers the report returns. Never from the report's own
// In-Reply-To or References: whoever writes a mail fills those in.
const findReportedMessageId = (parsed: ParsedMail): string | null => {
	const returned = parsed.attachments.find((attachment) => RETURNED_MAIL_TYPES.includes(attachment.contentType.toLowerCase()));
	const headerBlock = returned ? returned.content.toString('utf8').split(/\r?\n\r?\n/)[0] : '';

	return readFields(headerBlock).get('message-id')?.match(/<[^<>\s]+>/)?.[0] ?? null;
};

// What a mail reports, when it is a delivery report that says a mail was delayed or failed; null for any other mail,
// and for a report that names no mail or only says a mail arrived. Of several recipients, a failed one wins.
const readDeliveryReport = (parsed: ParsedMail, source: Buffer): DeliveryReport | null => {
	const contentType = parsed.headers.get('content-type') as { value?: string; params?: Record<string, string> } | undefined;
	const boundary = contentType?.params?.boundary;
	const isReport = contentType?.value?.toLowerCase() === 'multipart/report'
		&& contentType.params?.['report-type']?.toLowerCase() === 'delivery-status';

	if (!isReport || !boundary) {
		return null;
	}

	const statusPart = findStatusPart(source, boundary);
	const messageId = findReportedMessageId(parsed);

	if (!statusPart || !messageId) {
		return null;
	}

	// The first block is about the report itself (Reporting-MTA); each block after it is about one recipient.
	const recipients = statusPart.split(/\r?\n\s*\r?\n/).map(readFields);
	const failed = recipients.find((fields) => fields.get('action')?.toLowerCase() === 'failed');
	const delayed = recipients.find((fields) => fields.get('action')?.toLowerCase() === 'delayed');
	const recipient = failed ?? delayed;
	// "rfc822; someone@example.com": the part after the type is the address.
	const address = recipient?.get('final-recipient')?.replace(/^[^;]*;\s*/, '');

	if (!recipient || !address) {
		return null;
	}

	// "smtp; 550 5.1.1 …": the part after the type is what the server said.
	const diagnostic = recipient.get('diagnostic-code')?.replace(/^[^;]*;\s*/, '');
	return {
		messageId,
		recipient: address,
		problem: failed ? 'failed' : 'delayed',
		note: diagnostic || recipient.get('status') || null,
	};
};

// Marks the answer a delivery report is about (report_mail_delivery, which also tells whoever reads the mailbox).
// Returns whether the mail was such a report about one of the mailbox's answers, and so is not stored as a mail.
export const reportDelivery = async (admin: SupabaseAdmin, mailboxId: number, parsed: ParsedMail, source: Buffer): Promise<boolean> => {
	const report = readDeliveryReport(parsed, source);

	if (!report) {
		return false;
	}

	const { data, error } = await admin.rpc('report_mail_delivery', {
		target_mailbox_id: mailboxId,
		original_message_id: report.messageId,
		reported_recipient: report.recipient,
		problem: report.problem,
		note: report.note,
	});

	if (error) {
		throw error;
	}

	return data === true;
};
