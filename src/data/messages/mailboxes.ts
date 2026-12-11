// The mailboxes as "Berichten › Mailboxen" manages them, for the web developers alone: RLS shows them every mailbox
// and lets only them give one to a member of rank yakuza or higher; list_mailbox_holders() gives those members with
// only their name.

import type { QueryData } from '@supabase/supabase-js';
import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';

const selectMailboxes = () => getSupabase()
	.from('mailboxes')
	.select('id, address, member_id, last_synced_at, paused_until, last_error')
	.order('address');

const selectHolders = () => getSupabase().rpc('list_mailbox_holders');

// A mailbox with who holds it (member_id, null for nobody) and how mail-sync last did: last_synced_at is null when it
// never got through, paused_until and last_error say until when it skips the mailbox after a failed sign-in, and why.
export type ManagedMailbox = QueryData<ReturnType<typeof selectMailboxes>>[number];

// A member a mailbox can go to.
export type MailboxHolder = QueryData<ReturnType<typeof selectHolders>>[number];

// Which mailbox, and who holds it from now on: nobody without a holder.
type MailboxAssignment = {
	mailbox: ManagedMailbox;
	holder?: MailboxHolder;
};

const loadMailboxes = async () => {
	const [mailboxResult, holderResult] = await Promise.all([
		selectMailboxes().throwOnError(),
		selectHolders().throwOnError(),
	]);

	return {
		mailboxes: mailboxResult.data,
		holders: holderResult.data,
	};
};

// Every mailbox with who holds it and how mail-sync last did, and the members a mailbox can go to.
export const mailboxesQuery = () => queryOptions({
	queryKey: ['messages', 'mailboxes'],
	queryFn: loadMailboxes,
});

// Gives a mailbox to a member, or to nobody: the choice per mailbox. The holder then reads and answers its mail and
// hears about new mail.
export const useAssignMailbox = () => useSave({
	save: ({ mailbox, holder }: MailboxAssignment) => getSupabase()
		.from('mailboxes')
		.update({ member_id: holder ? holder.id : null })
		.eq('id', mailbox.id)
		.throwOnError(),
	success: ({ mailbox, holder }) => (holder ? `${mailbox.address} is nu van ${holder.name}.` : `${mailbox.address} is nu van niemand.`),
	failure: 'Dat lukte niet. Probeer het opnieuw.',
	refresh: [['messages', 'mailboxes']],
});
