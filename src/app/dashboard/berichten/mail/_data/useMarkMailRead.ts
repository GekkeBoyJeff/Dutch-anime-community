// What: marks a mail read, and loads the mail again, so its dot in the list goes.
// Why: a mail you open on "Berichten › Mail" is read. It happens by itself when the mail opens, not after a button, so
// no toast says it worked, nor that it did not: the dot then simply stays until the next time it opens.
// Use: const { mutate: markMailRead } = useMarkMailRead(); markMailRead(mailId);

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';

import { mailQuery } from './loadMail';

const markMailRead = async (mailId: number): Promise<void> => {
	const { error } = await getSupabase()
		.from('mail_messages')
		.update({ read_at: new Date().toISOString() })
		.eq('id', mailId);

	if (error) {
		throw error;
	}
};

export const useMarkMailRead = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: markMailRead,
		onSuccess: () => queryClient.invalidateQueries({ queryKey: mailQuery().queryKey }),
	});
};
