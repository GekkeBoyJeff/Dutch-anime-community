// What: loads the mailboxes the signed-in member may use and their newest conversations, each as its bubbles: the
// mails that came in with their files, and the answers of DAC, oldest first, as a query.
// Why: "Berichten › Mail" shows them as chats, for whoever holds a mailbox and for the web developers: RLS gives each
// only the mailboxes they may use. The Edge Function mail-sync copies new mail in every minute, and the database puts
// each mail in its conversation. The page's choice of mailbox, its views and its search work on these in the browser.
// The signed-in member's id tells which answers are "Jij".
// Use: const mail = useQuery(mailQuery(own.id));

import { queryOptions } from '@tanstack/react-query';

import type { MessageTopic } from '@/lib/messageTopics';
import { getSupabase } from '@/lib/supabase';

import { toAnswerItem } from '../../_data/toAnswerItem';
import type { ConversationItem } from '../../_parts/Conversation';

// A mailbox the member may use, for the choice above the list.
type MailMailbox = {
	id: number;
	address: string;
};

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

export type LoadedMail = {
	mailboxes: MailMailbox[];
	conversations: MailConversation[];
};

// The newest conversations the page loads; the views and the search work on these in the browser.
const CONVERSATION_LIMIT = 300;

const loadMail = async (ownMemberId: number): Promise<LoadedMail> => {
	const supabase = getSupabase();
	const [mailboxResult, conversationResult] = await Promise.all([
		supabase.from('mailboxes').select('id, address').order('address'),
		supabase
			.from('mail_conversations')
			.select('id, mailbox_id, subject, contact_address, contact_name, last_message_at, archived_at, messages:mail_messages (id, direction, topic, from_address, from_name, body, sent_or_received_at, created_at, read_at, sent_at, send_error, sent_by, attachments:mail_attachments (id, file_name, content_type, size_bytes))')
			.order('last_message_at', { ascending: false })
			.limit(CONVERSATION_LIMIT),
	]);

	if (mailboxResult.error) {
		throw mailboxResult.error;
	}

	if (conversationResult.error) {
		throw conversationResult.error;
	}

	const addresses = new Map(mailboxResult.data.map((mailbox) => [mailbox.id, mailbox.address]));
	const conversations = conversationResult.data.flatMap(({ messages, ...conversation }) => {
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
					return toAnswerItem(message, ownMemberId);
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

// The mail under ['messages', 'mail'], so an answer, a conversation read, archived or back in the inbox loads it again.
export const mailQuery = (ownMemberId: number) => queryOptions({
	queryKey: ['messages', 'mail'],
	queryFn: () => loadMail(ownMemberId),
});
