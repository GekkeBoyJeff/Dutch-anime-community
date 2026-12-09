// What: marks a form read, and loads the forms again, so its dot in the list and the count beside "Formulieren" go.
// Why: a form you open on "Berichten › Formulieren" is read. It happens by itself when it opens, not after a button,
// so no toast says it worked, nor that it did not: the dot then simply stays until the next time it opens.
// Use: const { mutate: markFormRead } = useMarkFormRead(); markFormRead(formId);

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';

const markFormRead = async (formId: number): Promise<void> => {
	const { error } = await getSupabase()
		.from('form_messages')
		.update({ read_at: new Date().toISOString() })
		.eq('id', formId)
		.is('read_at', null);

	if (error) {
		throw error;
	}
};

export const useMarkFormRead = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: markFormRead,
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ['messages', 'forms'] }),
	});
};
