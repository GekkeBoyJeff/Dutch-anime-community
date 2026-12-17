// The forms visitors sent through the contact form of the site, for "Berichten › Formulieren": loading them with their
// conversations, marking one read, removing one. RLS gives the forms to the Oyabun alone, and with them the conversation
// of each form in contact@: the answers of DAC and what the visitor wrote back by mail.

import { queryOptions } from '@tanstack/react-query';

import { CONVERSATION_MAIL_COLUMNS, findContact, loadAnswerWriters, loadContactMembers, toAnswerItem, toReceivedMailItem } from '@/data/messages/messages';
import type { ConversationMailRow, ConversationStart } from '@/data/messages/messages';
import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import type { MessageTopic } from '@/lib/messages/messageTopics';
import type { Fact } from '@/materials/components/FactList/FactList';
import type { ConversationItem, ConversationMember } from '@/materials/dashboard/messages/MessageConversation/MessageConversation';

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
	// The member whose site account has the mail address they gave. Undefined when no member has it.
	member?: ConversationMember;
	// How many of the loaded forms from the same address came before this one.
	earlierContactCount: number;
	// The form itself, then the mails of its conversation, oldest first: the answers of DAC and their replies by mail.
	items: ConversationItem[];
	// Their newest message: the form, or their newest reply by mail. The list shows its time and text.
	newestReceived: ConversationItem;
};

// The newest forms the page loads; the Filter, the archive and the search work on these in the browser.
const FORM_LIMIT = 500;

// A mail in the conversation of a form: an answer of DAC with who wrote it, or what they wrote back by mail.
const toFormMailItem = (mail: ConversationMailRow, ownMemberId: number, writers: Map<number, string>): ConversationItem => {
	if (mail.direction === 'out') {
		return toAnswerItem(mail, ownMemberId, writers);
	}

	return {
		...toReceivedMailItem(mail),
		via: 'per mail',
	};
};

const loadForms = async (ownMemberId: number): Promise<FormMessage[]> => {
	const { data } = await getSupabase()
		.from('form_messages')
		.select(`id, created_at, topic, page, name, email, discord_handle, subject, message, fields, read_at, archived_at, conversation:mail_conversations (mails:mail_messages (${CONVERSATION_MAIL_COLUMNS}))`)
		.order('created_at', { ascending: false })
		.limit(FORM_LIMIT)
		.throwOnError();
	const starts: ConversationStart[] = data.map((form) => ({
		address: form.email,
		at: form.created_at,
	}));
	const [members, writers] = await Promise.all([
		loadContactMembers(data.map((form) => form.email)),
		loadAnswerWriters(data.flatMap((form) => form.conversation?.mails ?? []), ownMemberId),
	]);

	const forms = data.map(({ message, fields, conversation, discord_handle: handle, ...form }): FormMessage => {
		const formItem: ConversationItem = {
			key: 'form',
			author: form.name,
			at: form.created_at,
			text: message,
			state: 'received',
			via: 'via het formulier',
			// The name they gave comes first, then their Discord name. The column is jsonb, so the generated types call
			// it Json; submit_form_message() only ever stores a list of {label, value}, in the order of the form.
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
		};
		const sortedMails = (conversation?.mails ?? []).toSorted((first, second) => first.sent_or_received_at.localeCompare(second.sent_or_received_at));
		const items = [formItem, ...sortedMails.map((mail) => toFormMailItem(mail, ownMemberId, writers))];

		return {
			...form,
			...findContact({
				address: form.email,
				at: form.created_at,
			}, starts, members),
			items,
			newestReceived: items.findLast((item) => item.state === 'received') ?? formItem,
		};
	});

	// What they sent last sorts the list: a reply by mail moves its form to the top, an answer of DAC does not.
	return forms.toSorted((first, second) => second.newestReceived.at.localeCompare(first.newestReceived.at));
};

// The newest forms, each with the mails of its conversation: the form with the name and its fields, then the answers
// written to it with who wrote them and the replies by mail with their files, newest reply or form first; and who sent
// it, found by their mail address, whom a click on their address shows. The signed-in member's id tells which answers
// are "Jij".
export const formsQuery = (ownMemberId: number) => queryOptions({
	queryKey: ['messages', 'forms'],
	queryFn: () => loadForms(ownMemberId),
});

// Marks a form read when it opens, so its dot and the count beside "Formulieren" go. The database reads its replies by
// mail with it, and mail-sync marks them read in contact@.
export const useMarkFormRead = () => useSave({
	save: (formId: number) => getSupabase()
		.from('form_messages')
		.update({ read_at: new Date().toISOString() })
		.eq('id', formId)
		.is('read_at', null)
		.throwOnError(),
	refresh: [['messages', 'forms']],
});

// Removes a form for good: "Verwijderen" in the ⋯ menu of an open form, for spam or for someone who asks. Its
// conversation goes with it, and mail-sync moves its mails to the Trash of contact@.
export const useDeleteForm = () => useSave({
	save: (form: FormMessage) => getSupabase().from('form_messages').delete().eq('id', form.id).throwOnError(),
	success: (form) => `Het bericht van ${form.name} is verwijderd.`,
	failure: 'Verwijderen lukte niet. Probeer het opnieuw.',
	refresh: [['messages', 'forms']],
});
