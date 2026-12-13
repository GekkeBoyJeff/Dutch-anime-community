// The mail of "Berichten › Mail": the mailboxes the signed-in member may use, their conversations as chats, marking one
// read, and deleting one. RLS gives whoever holds a mailbox and the web developers only the mailboxes they may use. The
// Edge Function mail-sync keeps them in step with the mailboxes on the mail server every minute, both ways, and the
// database puts each mail in its conversation.

import { queryOptions } from '@tanstack/react-query';

import { ANSWER_COLUMNS, loadAnswerWriters, toAnswerItem } from '@/data/messages/messages';
import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import type { MessageTopic } from '@/lib/messages/messageTopics';
import type { ConversationItem } from '@/materials/dashboard/messages/MessageConversation/MessageConversation';

// A conversation as the page shows it.
export type MailConversation = {
	id: number;
	mailbox_id: number;
	// The address of its mailbox.
	address: string;
	subject: string;
	contact_address: string;
	contact_name: string | null;
	last_message_at: string;
	archived_at: string | null;
	// The topic of its first mail, from the [Topic] in the subject; null without one.
	topic: MessageTopic | null;
	// Whether a mail that came in is not opened yet: the dot in the list.
	isUnread: boolean;
	// Its mails, oldest first.
	items: ConversationItem[];
};

// The newest conversations the page loads; the views and the search work on these in the browser.
const CONVERSATION_LIMIT = 300;

const loadMail = async (ownMemberId: number) => {
	const supabase = getSupabase();
	const [mailboxResult, conversationResult] = await Promise.all([
		supabase.from('mailboxes').select('id, address').order('address').throwOnError(),
		supabase
			.from('mail_conversations')
			.select(`id, mailbox_id, subject, contact_address, contact_name, last_message_at, archived_at, messages:mail_messages (${ANSWER_COLUMNS}, direction, topic, from_address, from_name, sent_or_received_at, read_at, attachments:mail_attachments (id, file_name, content_type, size_bytes))`)
			.order('last_message_at', { ascending: false })
			.limit(CONVERSATION_LIMIT)
			.throwOnError(),
	]);

	const addresses = new Map(mailboxResult.data.map((mailbox) => [mailbox.id, mailbox.address]));
	const answers = conversationResult.data.flatMap((conversation) => conversation.messages.filter((message) => message.direction === 'out'));
	const writers = await loadAnswerWriters(answers, ownMemberId);
	const conversations: MailConversation[] = conversationResult.data.flatMap(({ messages, ...conversation }) => {
		const sortedMessages = messages.toSorted((first, second) => first.sent_or_received_at.localeCompare(second.sent_or_received_at));
		const address = addresses.get(conversation.mailbox_id);

		// The conversation of a form holds only its answers until they reply by mail; "Formulieren" shows those. RLS
		// gives a conversation only with its mailbox, so the address is always there.
		if (!address || !sortedMessages.some((message) => message.direction === 'in')) {
			return [];
		}

		return [{
			...conversation,
			address,
			topic: sortedMessages[0]?.topic ?? null,
			isUnread: sortedMessages.some((message) => message.direction === 'in' && message.read_at === null),
			items: sortedMessages.map((message): ConversationItem => {
				if (message.direction === 'out') {
					return toAnswerItem(message, ownMemberId, writers);
				}

				return {
					key: `mail-${message.id}`,
					author: message.from_name ?? message.from_address,
					at: message.sent_or_received_at,
					text: message.body,
					state: 'received',
					attachments: message.attachments,
				};
			}),
		}];
	});

	return {
		mailboxes: mailboxResult.data,
		conversations,
	};
};

// The mailboxes and their newest conversations, each as its bubbles: the mails that came in with their files, and the
// answers of DAC with who wrote them, oldest first. The page's choice of mailbox, its views and its search work on these
// in the browser; the signed-in member's id tells which answers are "Jij".
export const mailQuery = (ownMemberId: number) => queryOptions({
	queryKey: ['messages', 'mail'],
	queryFn: () => loadMail(ownMemberId),
});

// Marks the mail that came in to a conversation read when it opens, so its dot and the count beside "Mail" go. mail-sync
// marks it read in the mailbox too.
export const useMarkMailRead = () => useSave({
	save: (conversationId: number) => getSupabase()
		.from('mail_messages')
		.update({ read_at: new Date().toISOString() })
		.eq('conversation_id', conversationId)
		.eq('direction', 'in')
		.is('read_at', null)
		.throwOnError(),
	refresh: [['messages', 'mail']],
});

// Removes a conversation with its mails and their files: "Verwijderen" in the ⋯ menu of an open conversation. The
// database lists its mails for mail-sync, which moves them to the mailbox's Trash on the server, where they stay 30 days.
export const useDeleteConversation = () => useSave({
	save: (conversation: MailConversation) => getSupabase().from('mail_conversations').delete().eq('id', conversation.id).throwOnError(),
	success: (conversation) => `Het gesprek met ${conversation.contact_name ?? conversation.contact_address} is verwijderd.`,
	failure: 'Verwijderen lukte niet. Probeer het opnieuw.',
	refresh: [['messages', 'mail']],
});
