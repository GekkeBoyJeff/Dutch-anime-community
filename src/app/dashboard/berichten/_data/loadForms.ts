// What: loads the newest forms visitors sent through the contact form of the site, each as the bubbles of its
// conversation: the form with its fields, then the answers already written to it, as a query.
// Why: "Berichten › Formulieren" shows them, for the Oyabun only (RLS gives the forms to nobody else). The page's views
// and search work on these in the browser. The signed-in member's id tells which answers are "Jij".
// Use: const forms = useQuery(formsQuery(own.id));

import { queryOptions } from '@tanstack/react-query';

import type { MessageTopic } from '@/lib/messageTopics';
import { getSupabase } from '@/lib/supabase';
import type { Fact } from '@/materials/components/FactList/FactList';

import type { ConversationItem } from '../_parts/Conversation';

import { toAnswerItem } from './toAnswerItem';

// A form as the page shows it.
export type FormMessage = {
	id: number;
	created_at: string;
	topic: MessageTopic;
	page: string;
	name: string;
	email: string;
	subject: string;
	// When it was opened; null shows the dot.
	read_at: string | null;
	// When it was put in the archive, out of the inbox.
	archived_at: string | null;
	// The form itself, then the answers, oldest first.
	items: ConversationItem[];
};

// The newest forms the page loads; the views and the search work on these in the browser.
const FORM_LIMIT = 500;

const loadForms = async (ownMemberId: number): Promise<FormMessage[]> => {
	const { data, error } = await getSupabase()
		.from('form_messages')
		.select('id, created_at, topic, page, name, email, subject, message, fields, read_at, archived_at, answers:mail_messages (id, body, created_at, sent_at, send_error, sent_by)')
		.order('created_at', { ascending: false })
		.limit(FORM_LIMIT);

	if (error) {
		throw error;
	}

	return data.map(({ message, fields, answers, ...form }) => {
		const sortedAnswers = answers.toSorted((first, second) => first.created_at.localeCompare(second.created_at));

		return {
			...form,
			items: [
				{
					key: 'form',
					author: form.name,
					at: form.created_at,
					text: message,
					state: 'received',
					// The column is jsonb, so the generated types call it Json; submit_form_message() only ever stores a
					// list of {label, value}, in the order of the form.
					facts: fields as Fact[],
				},
				...sortedAnswers.map((answer) => toAnswerItem(answer, ownMemberId)),
			],
		};
	});
};

// The forms under ['messages', 'forms'], so an answer, a form read, archived or removed loads them again.
export const formsQuery = (ownMemberId: number) => queryOptions({
	queryKey: ['messages', 'forms'],
	queryFn: () => loadForms(ownMemberId),
});
