// What: marks the mail that came in to a conversation read, and loads the mail again, so its dot in the list and the
// count beside "Mail" go.
// Why: a conversation you open on "Berichten › Mail" is read. It happens by itself when it opens, not after a button,
// so no toast says it worked, nor that it did not: the dot then simply stays until the next time it opens.
// Use: const { mutate: markMailRead } = useMarkMailRead(); markMailRead(conversationId);

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';

const markMailRead = async (conversationId: number): Promise<void> => {
	const { error } = await getSupabase()
		.from('mail_messages')
		.update({ read_at: new Date().toISOString() })
		.eq('conversation_id', conversationId)
		.eq('direction', 'in')
		.is('read_at', null);

	if (error) {
		throw error;
	}
};

export const useMarkMailRead = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: markMailRead,
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ['messages', 'mail'] }),
	});
};
