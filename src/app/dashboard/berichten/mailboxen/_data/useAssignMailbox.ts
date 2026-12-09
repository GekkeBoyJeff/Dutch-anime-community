// What: gives a mailbox to a member, or to nobody, and loads the mailboxes again. A toast says whether it worked.
// Why: the choice per mailbox on "Berichten › Mailboxen". The database lets only a web developer change it, and only to
// a member of rank yakuza or higher; the holder then reads and answers its mail and hears about new mail.
// Use: const assignMailbox = useAssignMailbox(); assignMailbox.mutate({ mailbox, holder });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

import { mailboxesQuery } from './loadMailboxes';
import type { MailboxHolder, ManagedMailbox } from './loadMailboxes';

// Which mailbox, and who holds it from now on: nobody without a holder.
type MailboxAssignment = {
	mailbox: ManagedMailbox;
	holder?: MailboxHolder;
};

const assignMailbox = async ({ mailbox, holder }: MailboxAssignment): Promise<void> => {
	const { error } = await getSupabase()
		.from('mailboxes')
		.update({ member_id: holder ? holder.id : null })
		.eq('id', mailbox.id);

	if (error) {
		throw error;
	}
};

export const useAssignMailbox = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: assignMailbox,
		// The toast shows as soon as the choice is saved; the save stays pending until the mailboxes have loaded again.
		onSuccess: (_data, { mailbox, holder }) => {
			notify({ title: holder ? `${mailbox.address} is nu van ${holder.name}.` : `${mailbox.address} is nu van niemand.` });

			return queryClient.invalidateQueries({ queryKey: mailboxesQuery().queryKey });
		},
		onError: () => notify({
			type: 'error',
			title: 'Dat lukte niet. Probeer het opnieuw.',
		}),
	});
};
