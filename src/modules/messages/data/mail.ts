// The mail of "Berichten › Mail": the mailboxes the signed-in member may use, their conversations as chats, a new mail,
// marking one read, and deleting one. RLS gives whoever holds a mailbox and the web developers only the mailboxes they may use. The
// Edge Function mail-sync keeps them in step with the mailboxes on the mail server every minute, both ways, and the
// database puts each mail in its conversation. The conversation of a form lives in "Formulieren" (forms.ts), not here.

import { queryOptions, useQuery, useQueryClient } from '@tanstack/react-query';

import { combineQueries } from '@/data/combineQueries';
import { getSupabase } from '@/data/supabase';
import { useSave, useSaveSwitch } from '@/data/useSave';
import { mailOrganisationsQuery } from '@/modules/cons/data/contacts';
import type { MailOrganisation } from '@/modules/cons/data/contacts';
import { changeMenuCount } from '@/modules/dashboard/data/menuCounts';
import type { MessageTopic } from '@/modules/messages/data/forms';
import { buildMailArguments, CONVERSATION_MAIL_COLUMNS, findAnswerAuthor, loadAnswerWriters, loadContactMembers, sortConversationMails, toConversationItem } from '@/modules/messages/data/messages';
import type { ConversationItem, ConversationMailRow, ConversationMember, MessageDraft } from '@/modules/messages/data/messages';
import { removeTopicMarker } from '@/modules/messages/lib/messageTopics';
import type { IconName } from '@/types/shapeNames';

// A mailbox a new mail can go from, with the names of the others who hold it ("Jij en Bram").
export type ComposerMailbox = {
	id: number;
	address: string;
	// Empty when only the member holds it.
	otherHolders: string[];
};

// A conversation as the page shows it.
export type MailConversation = {
	id: number;
	mailbox_id: number;
	// The address of its mailbox.
	address: string;
	// The subject without its [Topic], which the Filter chooses by.
	subject: string;
	contact_address: string;
	contact_name: string | null;
	// The member whose site account has the address it is with. Undefined when no member has it.
	member?: ConversationMember;
	last_message_at: string;
	archived_at: string | null;
	// The topic of its first mail, from the [Topic] in the subject; null without one.
	topic: MessageTopic | null;
	// Whether a mail that came in is not opened yet: the dot in the list.
	isUnread: boolean;
	// Its mails, oldest first.
	items: ConversationItem[];
	// Who wrote the newest mail when it is an answer of DAC, before its text in the list: "Jij" for the signed-in member,
	// else their first name. Undefined when the newest mail came in.
	previewAuthor?: string;
	// The organisation of the cons its address belongs to (useMailFrame). Undefined for none.
	organisation?: string;
};

// The newest conversations the page loads; the Filter, the archive and the search work on these in the browser.
const CONVERSATION_LIMIT = 300;

// Who wrote an answer, before its text in the list of conversations: "Jij" for the signed-in member, else the first
// name of who wrote it ("Bram"), or "DAC" when the answer has no writer any more.
const findPreviewAuthor = (answer: ConversationMailRow, ownMemberId: number, writers: Map<number, string>): string => {
	if (answer.sent_by === ownMemberId) {
		return 'Jij';
	}

	const author = findAnswerAuthor(answer, writers);

	return author.split(/\s+/)[0] ?? author;
};

const loadMail = async (ownMemberId: number) => {
	const supabase = getSupabase();
	const [mailboxResult, ownMailboxResult, conversationResult] = await Promise.all([
		supabase.from('mailboxes').select('id, address, paused_until, last_synced_at').order('address').throwOnError(),
		supabase.rpc('list_own_mailboxes', undefined, { get: true }).throwOnError(),
		supabase
			.from('mail_conversations')
			.select(`id, mailbox_id, subject, contact_address, contact_name, last_message_at, archived_at, messages:mail_messages (${CONVERSATION_MAIL_COLUMNS}, topic, read_at)`)
			.is('form_message_id', null)
			.order('last_message_at', { ascending: false })
			.limit(CONVERSATION_LIMIT)
			.throwOnError(),
	]);

	const addresses = new Map(mailboxResult.data.map((mailbox) => [mailbox.id, mailbox.address]));
	const answers = conversationResult.data.flatMap((conversation) => conversation.messages.filter((message) => message.direction === 'out'));
	const [writers, members] = await Promise.all([
		loadAnswerWriters(answers),
		loadContactMembers(conversationResult.data.map((conversation) => conversation.contact_address)),
	]);
	const conversations: MailConversation[] = conversationResult.data.flatMap(({ messages, ...conversation }) => {
		const sortedMessages = sortConversationMails(messages);
		const address = addresses.get(conversation.mailbox_id);
		const firstMessage = sortedMessages[0];
		const newestMessage = sortedMessages.at(-1);

		// A conversation DAC started with a new mail holds only answers until someone writes back, and shows like any other.
		// RLS gives a conversation only with its mailbox, so the address is always there.
		if (!address || !firstMessage) {
			return [];
		}

		return [{
			...conversation,
			subject: removeTopicMarker(conversation.subject),
			address,
			topic: firstMessage.topic,
			isUnread: sortedMessages.some((message) => message.direction === 'in' && message.read_at === null),
			items: sortedMessages.map((message) => toConversationItem(message, writers)),
			previewAuthor: newestMessage?.direction === 'out' ? findPreviewAuthor(newestMessage, ownMemberId, writers) : undefined,
			member: members.get(conversation.contact_address),
		}];
	});

	const ownMailboxes: ComposerMailbox[] = ownMailboxResult.data.map((mailbox) => ({
		id: mailbox.id,
		address: mailbox.address,
		otherHolders: mailbox.other_holders,
	}));

	return {
		mailboxes: mailboxResult.data,
		ownMailboxes,
		conversations,
	};
};

// The mailboxes, with whether mail-sync can fetch their mail; those the signed-in member holds and sends new mail from
// (with who else holds each); and their newest conversations, each with its mails: the mails that came in with their
// files, and the answers of DAC with who wrote them, oldest first; and the member each is with, found by their mail
// address, whom a click on their address shows. The page's Filter, archive and search work on these in the browser;
// the signed-in member's id tells which answers the list calls "Jij".
export const mailQuery = (ownMemberId: number) => queryOptions({
	queryKey: ['messages', 'mail'],
	queryFn: () => loadMail(ownMemberId),
});

// What the frame of "Berichten › Mail" gives its page.
export type MailFrame = {
	// The mailboxes the member may use; paused_until is set while mail-sync cannot sign in to one and skips it, and
	// last_synced_at says when it last fetched its mail.
	mailboxes: Awaited<ReturnType<typeof loadMail>>['mailboxes'];
	// The mailboxes the member holds, which a new mail goes from, each with the names of the others who hold it.
	ownMailboxes: ComposerMailbox[];
	conversations: MailConversation[];
	organisations: MailOrganisation[];
	// Every address the search knows, with the name behind it ('' for none).
	knownAddresses: Map<string, string>;
	// What the fields Aan, Cc and Bcc suggest: each organisation with its addresses, then everyone else who wrote.
	addressSections: AddressFieldSection[];
};

// A mail address, with the name of whom it belongs to.
export type AddressChoice = {
	address: string;
	// Whose it is ("Mark Peters"): on its chip before the address, and under it in the suggestions. Defaults to none:
	// the address alone.
	name?: string;
};

// The addresses to suggest under one heading: an organisation with its addresses, or the people who wrote.
export type AddressFieldSection = {
	heading: string;
	// The icon before the heading.
	icon: IconName;
	items: AddressChoice[];
};

// Each organisation of the cons with its addresses, then everyone else who wrote, as Aan, Cc and Bcc suggest them.
const buildAddressSections = (organisations: MailOrganisation[], knownAddresses: Map<string, string>): AddressFieldSection[] => {
	const organisationAddresses = new Set(organisations.flatMap((organisation) => organisation.addresses.map((entry) => entry.address)));
	const otherAddresses = [...knownAddresses].filter(([address]) => !organisationAddresses.has(address));

	return [
		...organisations.map((organisation) => ({
			heading: organisation.name,
			icon: 'building' as const,
			items: organisation.addresses,
		})),
		{
			heading: 'Mensen die mailden',
			icon: 'at-sign',
			items: otherAddresses.map(([address, name]) => ({
				address,
				name: name || undefined,
			})),
		},
	];
};

// The frame of "Berichten › Mail": its mailboxes and conversations, each with its address in lower case and the
// organisation of the cons that address belongs to; the organisations; and every address it knows with the name behind
// it (of a con's contact, else of who wrote), for the search. The page waits for the organisations too, so its rows
// enter with their organisation, but it does not fail with them: without them the search finds addresses and mails.
export const useMailFrame = (ownMemberId: number) => {
	const mail = useQuery(mailQuery(ownMemberId));
	const organisations = useQuery(mailOrganisationsQuery());
	const organisationList: MailOrganisation[] = organisations.data ?? [];
	const organisationByAddress = new Map<string, string>();
	const knownAddresses = new Map<string, string>();

	// The organisations come by name: an address of contacts of several goes with the first, as the bell names it.
	for (const organisation of organisationList) {
		for (const entry of organisation.addresses) {
			if (!organisationByAddress.has(entry.address)) {
				organisationByAddress.set(entry.address, organisation.name);
				knownAddresses.set(entry.address, entry.name);
			}
		}
	}

	const conversations: MailConversation[] = (mail.data?.conversations ?? []).map((conversation) => {
		const address = conversation.contact_address.toLowerCase();

		if (!knownAddresses.has(address)) {
			knownAddresses.set(address, conversation.contact_name ?? '');
		}

		return {
			...conversation,
			contact_address: address,
			organisation: organisationByAddress.get(address),
		};
	});

	const frame: MailFrame = {
		mailboxes: mail.data?.mailboxes ?? [],
		ownMailboxes: mail.data?.ownMailboxes ?? [],
		conversations,
		organisations: organisationList,
		knownAddresses,
		addressSections: buildAddressSections(organisationList, knownAddresses),
	};

	return combineQueries([mail], frame, [organisations]);
};

// A new mail as "Nieuwe mail" sends it: the mailbox it goes from, and the mail as written.
type NewMail = {
	mailboxId: number;
	ownMemberId: number;
	draft: MessageDraft;
};

// Sends a new mail: "Versturen" under "Nieuwe mail". The files are uploaded first. send_new_mail() makes a conversation
// with the mail as its first answer, only from a mailbox the member may use, and asks mail-sync to send it at once; it
// returns the conversation, which the page then opens.
export const useSendNewMail = () => useSave({
	save: async ({ mailboxId, ownMemberId, draft }: NewMail) => {
		const mail = await buildMailArguments(ownMemberId, draft);
		const { data } = await getSupabase().rpc('send_new_mail', {
			...mail,
			target_mailbox_id: mailboxId,
			subject: draft.subject,
		}).throwOnError();

		return data;
	},
	failure: 'Niet verstuurd. Probeer het opnieuw.',
	refresh: [['messages']],
});

const markConversationRead = async (conversationId: number): Promise<void> => {
	await getSupabase()
		.from('mail_messages')
		.update({ read_at: new Date().toISOString() })
		.eq('conversation_id', conversationId)
		.eq('direction', 'in')
		.is('read_at', null)
		.throwOnError();
};

// Marks the mail that came in to a conversation read when it opens, in the mail the signed-in member (ownMemberId) has
// loaded. Its dot in the list, the count beside "Mail" and the dot beside "Berichten" go at once, before the database
// answers, and come back with a toast when saving fails; both load again after the answer. mail-sync marks it read in
// the mailbox too.
export const useMarkMailRead = (ownMemberId: number) => {
	const queryClient = useQueryClient();
	const { queryKey } = mailQuery(ownMemberId);

	// Shows one conversation read in the loaded mail, or unread again (isBack) when saving failed. The count beside
	// "Mail" moves only when the dot does, and only for a conversation in the inbox, the only ones it counts.
	const showRead = (conversationId: number, isBack: boolean) => {
		const shown = queryClient.getQueryData(queryKey)?.conversations.find((conversation) => conversation.id === conversationId);

		if (!shown || shown.isUnread === isBack) {
			return;
		}

		queryClient.setQueryData(queryKey, (mail) => mail && {
			...mail,
			conversations: mail.conversations.map((conversation) => (conversation.id === conversationId
				? {
					...conversation,
					isUnread: isBack,
				}
				: conversation)),
		});

		if (shown.archived_at === null) {
			changeMenuCount(queryClient, queryKey, isBack ? 1 : -1);
		}
	};

	return useSaveSwitch({
		queryKey,
		mutationKey: [...queryKey, 'read'],
		save: markConversationRead,
		show: showRead,
		failure: 'Als gelezen markeren lukte niet. Probeer het opnieuw.',
		refresh: queryKey,
	});
};

// Removes a conversation with its mails and their files: "Verwijderen" in the ⋯ menu of an open conversation. The
// database lists its mails for mail-sync, which moves them to the mailbox's Trash on the server, where they stay 30 days.
export const useDeleteConversation = () => useSave({
	save: (conversation: MailConversation) => getSupabase().from('mail_conversations').delete().eq('id', conversation.id).throwOnError(),
	success: (conversation) => `Het gesprek met ${conversation.contact_name ?? conversation.contact_address} is verwijderd.`,
	failure: 'Verwijderen lukte niet. Probeer het opnieuw.',
	refresh: [['messages', 'mail']],
});
