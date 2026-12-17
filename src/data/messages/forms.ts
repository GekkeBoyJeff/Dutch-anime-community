// The forms visitors sent through the contact forms of the site, for "Berichten › Formulieren": loading them with their
// conversations and how each form stands on the site now, marking one read, removing one. RLS gives the forms to the Oyabun alone, and with them the conversation
// of each form in contact@: the answers of DAC and what the visitor wrote back by mail.

import { queryOptions } from '@tanstack/react-query';

import { loadSiteForms } from '@/data/content/siteForms';
import type { SiteForm } from '@/data/content/siteForms';
import { CONVERSATION_MAIL_COLUMNS, findContact, loadAnswerWriters, loadContactMembers, toAnswerItem, toReceivedMailItem } from '@/data/messages/messages';
import type { ConversationMailRow, ConversationStart } from '@/data/messages/messages';
import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import { buildPageSitePath } from '@/lib/content/buildContentUrls';
import { TOPICS } from '@/lib/messages/messageTopics';
import type { MessageTopic } from '@/lib/messages/messageTopics';
import type { Fact } from '@/materials/components/FactList/FactList';
import type { ConversationFormNotice, ConversationItem, ConversationMember } from '@/materials/dashboard/messages/MessageConversation/MessageConversation';

// A form as the page shows it.
export type FormMessage = {
	id: number;
	created_at: string;
	topic: MessageTopic;
	name: string;
	email: string;
	subject: string;
	// The name of the form it came from ("Help mee"); a form without one is called after its topic.
	formName: string;
	// The page it was filled in on, as the page's own address ("/help-mee").
	filledOn: string;
	// The page a form of that name stands on now. Undefined when no such form is on the site any more.
	formPath?: string;
	// Whether DAC answered it.
	isAnswered: boolean;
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

// The page a form was filled in on, as the page's own address: the address the browser showed, without its slash at
// the end ('/contact/' is '/contact'; '/' stays).
const toPagePath = (address: string): string => address.replace(/\/+$/, '') || '/';

// What changed on the site since a form was filled in: the form with its name is on no page any more, stands on
// another page, or asks other questions on its page than the ones it was sent with. Undefined when it stands as it was.
const findFormNotice = (sentQuestions: string[], filledOn: string, sender: string, sameName: SiteForm[]): ConversationFormNotice | undefined => {
	const here = sameName.find((siteForm) => siteForm.path === filledOn);
	const now = sameName[0];
	const firstName = sender.split(/\s+/)[0];

	if (!now) {
		return { text: 'Dit formulier staat niet meer op de site. De antwoorden blijven hier, en je kunt nog gewoon antwoorden.' };
	}

	if (!here) {
		return {
			text: `Dit formulier staat nu op ${now.path}. ${firstName} vulde het in op ${filledOn}.`,
			action: {
				value: `Naar ${now.path}`,
				url: buildPageSitePath(now.path),
			},
		};
	}

	if (sentQuestions.some((question) => !here.questions.includes(question))) {
		return {
			text: `Het formulier op ${filledOn} is daarna aangepast. Dit zijn de vragen zoals ${firstName} ze zag.`,
			action: {
				value: 'Formulier nu',
				url: buildPageSitePath(filledOn),
			},
		};
	}

	return undefined;
};

const loadForms = async (ownMemberId: number): Promise<FormMessage[]> => {
	const { data } = await getSupabase()
		.from('form_messages')
		.select(`id, created_at, topic, form_name, page, name, email, discord_handle, subject, message, fields, read_at, archived_at, conversation:mail_conversations (mails:mail_messages (${CONVERSATION_MAIL_COLUMNS}))`)
		.order('created_at', { ascending: false })
		.limit(FORM_LIMIT)
		.throwOnError();
	const starts: ConversationStart[] = data.map((form) => ({
		address: form.email,
		at: form.created_at,
	}));
	const [members, writers, siteForms] = await Promise.all([
		loadContactMembers(data.map((form) => form.email)),
		loadAnswerWriters(data.flatMap((form) => form.conversation?.mails ?? []), ownMemberId),
		loadSiteForms(),
	]);

	const forms = data.map(({ message, fields, conversation, page, discord_handle: handle, form_name: storedName, ...form }): FormMessage => {
		// The column is jsonb, so the generated types call it Json; submit_form_message() only ever stores a list of
		// {label, value}, in the order of the form.
		const sentFields = fields as Fact[];
		// A message without a stored name (from a page that is gone, or a form whose name was emptied) is called after its
		// topic, but only a stored name is compared with the forms on the site.
		const formName = storedName ?? TOPICS.find((topic) => topic.value === form.topic)?.label ?? 'Contact';
		const filledOn = toPagePath(page);
		const sameName = storedName ? siteForms.filter((siteForm) => siteForm.name === storedName) : [];
		const formItem: ConversationItem = {
			key: 'form',
			author: form.name,
			at: form.created_at,
			text: message,
			state: 'received',
			form: {
				name: formName,
				page: filledOn,
				notice: findFormNotice(sentFields.map((field) => field.label), filledOn, form.name, sameName),
				// The name they gave comes first, then their Discord name, the questions of the form, and the message last.
				facts: [
					{
						label: 'Naam',
						value: form.name,
					},
					...(handle ? [{
						label: 'Discord',
						value: `@${handle}`,
					}] : []),
					...sentFields,
					{
						label: 'Bericht',
						value: message,
					},
				],
			},
		};
		const sortedMails = (conversation?.mails ?? []).toSorted((first, second) => first.sent_or_received_at.localeCompare(second.sent_or_received_at));
		const items = [formItem, ...sortedMails.map((mail) => toFormMailItem(mail, ownMemberId, writers))];

		return {
			...form,
			...findContact({
				address: form.email,
				at: form.created_at,
			}, starts, members),
			formName,
			filledOn,
			formPath: (sameName.find((siteForm) => siteForm.path === filledOn) ?? sameName[0])?.path,
			isAnswered: items.some((item) => item.state !== 'received'),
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
