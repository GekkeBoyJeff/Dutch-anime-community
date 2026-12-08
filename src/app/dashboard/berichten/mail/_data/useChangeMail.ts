// What: puts a mail in the archive, takes it back to the inbox, or marks it unread again, and loads the mail again. A
// toast says whether it worked.
// Why: "Archiveren" and "Terug naar de inbox" under an open mail on "Berichten › Mail", and "Markeren als ongelezen" in
// its ⋯ menu.
// Use: const changeMail = useChangeMail(); changeMail.mutate({ mailId, change: 'archive' });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

import { mailQuery } from './loadMail';

// What a button does to a mail.
type MailChange = 'archive' | 'unarchive' | 'unread';

// Which mail, and what to do with it.
type MailChangeRequest = {
	mailId: number;
	change: MailChange;
};

// What the toast says once a change is saved.
const DONE_TEXTS: Record<MailChange, string> = {
	archive: 'Gearchiveerd.',
	unarchive: 'Terug in de inbox.',
	unread: 'Staat weer als ongelezen.',
};

// The columns a change sets: when the mail went into the archive (none for the inbox), or that it was never read.
const buildMailUpdate = (change: MailChange): { read_at?: null; archived_at?: string | null } => {
	if (change === 'archive') {
		return { archived_at: new Date().toISOString() };
	}

	if (change === 'unarchive') {
		return { archived_at: null };
	}

	return { read_at: null };
};

const changeMail = async ({ mailId, change }: MailChangeRequest): Promise<void> => {
	const { error } = await getSupabase()
		.from('mail_messages')
		.update(buildMailUpdate(change))
		.eq('id', mailId);

	if (error) {
		throw error;
	}
};

export const useChangeMail = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: changeMail,
		// The toast shows as soon as the mail is saved; the save stays pending until the mail has loaded again.
		onSuccess: (_data, { change }) => {
			notify({ title: DONE_TEXTS[change] });

			return queryClient.invalidateQueries({ queryKey: mailQuery().queryKey });
		},
		onError: () => notify({
			type: 'error',
			title: 'Dat lukte niet. Probeer het opnieuw.',
		}),
	});
};
