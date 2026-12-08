// What: loads the newest mail that came in to contact@, each with its files and the answers already sent to it, as a
// query.
// Why: "Berichten › Mail" shows it, for the Oyabun only. The Edge Function mail-sync copies new mail in every minute
// over IMAP; an answer is a mail too, going out. The page's views and search work on these in the browser.
// Use: const mail = useQuery(mailQuery());

import { queryOptions } from '@tanstack/react-query';

import type { MessageTopic } from '@/lib/messageTopics';
import { getSupabase } from '@/lib/supabase';

import type { MailReply } from '../../_parts/ReplyBox';

// A file that came with a mail.
export type Attachment = {
	id: number;
	file_name: string;
	size_bytes: number;
	storage_path: string;
};

// A mail as the page loads it, with its files and the answers already sent to it.
export type Mail = {
	id: number;
	topic: MessageTopic | null;
	from_address: string;
	from_name: string | null;
	subject: string;
	body: string;
	sent_or_received_at: string;
	read_at: string | null;
	archived_at: string | null;
	attachments: Attachment[];
	answers: MailReply[];
};

// The newest mails the page loads; the views and the search work on these in the browser.
const MAIL_LIMIT = 500;

// Loads the mails first, then only the answers to those mails, oldest first.
const loadMail = async (): Promise<Mail[]> => {
	const supabase = getSupabase();
	const { data: mails, error } = await supabase
		.from('mail_messages')
		.select('id, topic, from_address, from_name, subject, body, sent_or_received_at, read_at, archived_at, attachments:mail_attachments (id, file_name, size_bytes, storage_path)')
		.eq('direction', 'in')
		.order('sent_or_received_at', { ascending: false })
		.limit(MAIL_LIMIT);

	if (error) {
		throw error;
	}

	const { data: answers, error: answersError } = await supabase
		.from('mail_messages')
		.select('id, reply_to_mail_id, body, created_at, sent_at, send_error')
		.eq('direction', 'out')
		.in('reply_to_mail_id', mails.map((mail) => mail.id))
		.order('created_at');

	if (answersError) {
		throw answersError;
	}

	return mails.map((mail) => ({
		...mail,
		answers: answers.filter((answer) => answer.reply_to_mail_id === mail.id),
	}));
};

// The mail under ['messages', 'mail'], so an answer, a mail read, archived or back in the inbox loads it again.
export const mailQuery = () => queryOptions({
	queryKey: ['messages', 'mail'],
	queryFn: loadMail,
});
