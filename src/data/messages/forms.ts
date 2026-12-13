// The forms visitors sent through the contact form of the site, for "Berichten › Formulieren": loading them, marking
// one read, removing one. RLS gives the forms to the Oyabun alone.

import { queryOptions } from '@tanstack/react-query';

import { loadMembersByHandle } from '@/data/members/memberSearches';
import { ANSWER_COLUMNS, loadAnswerWriters, toAnswerItem } from '@/data/messages/messages';
import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import type { MessageTopic } from '@/lib/messages/messageTopics';
import type { Fact } from '@/materials/components/FactList/FactList';
import type { ConversationItem } from '@/materials/dashboard/messages/MessageConversation/MessageConversation';
import type { PeopleListItem } from '@/materials/dashboard/PeopleList/PeopleList';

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
	// The member whose Discord name the form gave, exactly. Undefined when it gave none, or one no member has.
	member?: PeopleListItem;
	// The form itself, then the answers, oldest first.
	items: ConversationItem[];
};

// The newest forms the page loads; the views and the search work on these in the browser.
const FORM_LIMIT = 500;

const loadForms = async (ownMemberId: number): Promise<FormMessage[]> => {
	const { data } = await getSupabase()
		.from('form_messages')
		.select(`id, created_at, topic, page, name, email, discord_handle, subject, message, fields, read_at, archived_at, answers:mail_messages (${ANSWER_COLUMNS})`)
		.order('created_at', { ascending: false })
		.limit(FORM_LIMIT)
		.throwOnError();
	const handles = new Set(data.map((form) => form.discord_handle).filter((handle) => handle !== null));
	const [members, writers] = await Promise.all([
		loadMembersByHandle([...handles]),
		loadAnswerWriters(data.flatMap((form) => form.answers), ownMemberId),
	]);

	return data.map(({ message, fields, answers, discord_handle: handle, ...form }) => {
		const sortedAnswers = answers.toSorted((first, second) => first.created_at.localeCompare(second.created_at));

		return {
			...form,
			member: handle ? members.get(handle) : undefined,
			items: [
				{
					key: 'form',
					author: form.name,
					at: form.created_at,
					text: message,
					state: 'received',
					via: 'via het formulier',
					// The name they gave comes first, then their Discord name. The column is jsonb, so the generated
					// types call it Json; submit_form_message() only ever stores a list of {label, value}, in the
					// order of the form.
					facts: [
						{
							label: 'Naam',
							value: form.name,
						},
						...(handle ? [{
							label: 'Discord',
							value: `@${handle}`,
						}] : []),
						...(fields as Fact[]),
					],
				},
				...sortedAnswers.map((answer) => toAnswerItem(answer, ownMemberId, writers)),
			],
		};
	});
};

// The newest forms, each as the bubbles of its conversation: the form with the name and its fields, then the answers
// already written to it, with who wrote them; and, for a form whose Discord name is a member's, that member's line. The
// signed-in member's id tells which answers are "Jij".
export const formsQuery = (ownMemberId: number) => queryOptions({
	queryKey: ['messages', 'forms'],
	queryFn: () => loadForms(ownMemberId),
});

// Marks a form read when it opens, so its dot and the count beside "Formulieren" go.
export const useMarkFormRead = () => useSave({
	save: (formId: number) => getSupabase()
		.from('form_messages')
		.update({ read_at: new Date().toISOString() })
		.eq('id', formId)
		.is('read_at', null)
		.throwOnError(),
	refresh: [['messages', 'forms']],
});

// Removes a form for good: "Verwijderen" in the ⋯ menu of an open form, for spam or for someone who asks.
export const useDeleteForm = () => useSave({
	save: (form: FormMessage) => getSupabase().from('form_messages').delete().eq('id', form.id).throwOnError(),
	success: (form) => `Het bericht van ${form.name} is verwijderd.`,
	failure: 'Verwijderen lukte niet. Probeer het opnieuw.',
	refresh: [['messages', 'forms']],
});
