// The mailboxes as "Berichten › Mailboxen" manages them, for the web developers alone: RLS shows them every mailbox
// with its holders and its conversations, set_mailbox_holders() lets only them choose who holds one, and
// list_mailbox_holders() gives the members who may hold a mailbox (yakuza and higher) with their name, Discord
// photo and rank.

import type { QueryData } from '@supabase/supabase-js';
import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import { formatList } from '@/lib/formatList';

const selectMailboxes = () => getSupabase()
	.from('mailboxes')
	.select('id, address, last_synced_at, paused_until, last_error, holders:mailbox_holders (member_id)')
	.order('address');

const selectPossibleHolders = () => getSupabase().rpc('list_mailbox_holders', undefined, { get: true });

// The conversations in the inbox of every mailbox, each with the mails that came in to it and whether they were read,
// the same conversations "Berichten › Mail" lists and its count in the menu counts: the inner join leaves out a
// conversation without a mail that came in. A form's conversation is left out: it lives in "Formulieren".
const selectInboxConversations = () => getSupabase()
	.from('mail_conversations')
	.select('mailbox_id, mail_messages!inner (read_at)')
	.is('archived_at', null)
	.is('form_message_id', null)
	.eq('mail_messages.direction', 'in');

// A mailbox with who holds it (holders, empty for nobody) and how mail-sync last did: last_synced_at is null when it
// never got through, paused_until and last_error say until when it skips the mailbox after a failed sign-in, and why.
type MailboxRow = QueryData<ReturnType<typeof selectMailboxes>>[number];

// A mailbox as "Mailboxen" shows it: the stored mailbox, and what is in its inbox.
export type ManagedMailbox = MailboxRow & {
	// How many conversations are in its inbox, as "Berichten › Mail" lists them.
	inboxCount: number;
	// How many of those have mail that came in and nobody opened yet.
	newCount: number;
};

// A member a mailbox can go to: someone who may hold a mailbox.
export type PossibleMailboxHolder = QueryData<ReturnType<typeof selectPossibleHolders>>[number];

// Which mailbox, and who holds it from now on: nobody for an empty list.
type MailboxAssignment = {
	mailbox: ManagedMailbox;
	holders: PossibleMailboxHolder[];
};

const loadMailboxes = async () => {
	const [mailboxResult, possibleHolderResult, conversationResult] = await Promise.all([
		selectMailboxes().throwOnError(),
		selectPossibleHolders().throwOnError(),
		selectInboxConversations().throwOnError(),
	]);
	const mailboxes: ManagedMailbox[] = mailboxResult.data.map((mailbox) => {
		const conversations = conversationResult.data.filter((conversation) => conversation.mailbox_id === mailbox.id);
		const newConversations = conversations.filter((conversation) => conversation.mail_messages.some((mail) => mail.read_at === null));

		return {
			...mailbox,
			inboxCount: conversations.length,
			newCount: newConversations.length,
		};
	});

	return {
		mailboxes,
		possibleHolders: possibleHolderResult.data,
	};
};

// Every mailbox with who holds it, how mail-sync last did and what is in its inbox, and the members a mailbox can go
// to.
export const mailboxesQuery = () => queryOptions({
	queryKey: ['messages', 'mailboxes'],
	queryFn: loadMailboxes,
});

// Sets who holds a mailbox, one or more members or nobody: the choice per mailbox. Every holder then reads and answers
// its mail and hears about new mail; without one, the web developers hear about it.
export const useSetMailboxHolders = () => useSave({
	save: ({ mailbox, holders }: MailboxAssignment) => getSupabase()
		.rpc('set_mailbox_holders', {
			target_mailbox_id: mailbox.id,
			holder_ids: holders.map((holder) => holder.id),
		})
		.throwOnError(),
	success: ({ mailbox, holders }) => {
		if (holders.length === 0) {
			return `${mailbox.address} is nu van niemand.`;
		}

		return `${mailbox.address} is nu van ${formatList(holders.map((holder) => holder.name))}.`;
	},
	failure: 'Dat lukte niet. Probeer het opnieuw.',
	refresh: [['messages', 'mailboxes']],
});
