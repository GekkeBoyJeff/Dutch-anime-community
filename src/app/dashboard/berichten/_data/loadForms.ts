// What: loads the newest forms visitors sent through the contact form of the site, each with the answers already sent
// to it, as a query.
// Why: "Berichten › Formulieren" shows them, for the Oyabun only (RLS gives the forms to nobody else). The page's views
// and search work on these in the browser.
// Use: const forms = useQuery(formsQuery());

import { queryOptions } from '@tanstack/react-query';

import type { MessageTopic } from '@/lib/messageTopics';
import { getSupabase } from '@/lib/supabase';

import type { MailReply } from '../_parts/ReplyBox';

// One field of a form beyond name, e-mail and message, such as "Discord".
type FormField = {
	label: string;
	value: string;
};

// A form as the page loads it, with the answers already sent to it.
export type FormMessage = {
	id: number;
	created_at: string;
	topic: MessageTopic;
	page: string;
	name: string;
	email: string;
	subject: string;
	message: string;
	fields: FormField[];
	handled_at: string | null;
	answers: MailReply[];
};

// The newest forms the page loads; the views and the search work on these in the browser.
const FORM_LIMIT = 500;

const loadForms = async (): Promise<FormMessage[]> => {
	const { data, error } = await getSupabase()
		.from('form_messages')
		.select('id, created_at, topic, page, name, email, subject, message, fields, handled_at, answers:mail_messages (id, body, created_at, sent_at, send_error)')
		.order('created_at', { ascending: false })
		.limit(FORM_LIMIT);

	if (error) {
		throw error;
	}

	return data.map((form) => ({
		...form,
		// The column is jsonb, so the generated types call it Json; submit_form_message() only ever stores a list of
		// {label, value}, in the order of the form.
		fields: form.fields as FormField[],
		answers: form.answers.toSorted((first, second) => first.created_at.localeCompare(second.created_at)),
	}));
};

// The forms under ['messages', 'forms'], so an answer, a form marked handled or a form removed loads them again.
export const formsQuery = () => queryOptions({
	queryKey: ['messages', 'forms'],
	queryFn: loadForms,
});
