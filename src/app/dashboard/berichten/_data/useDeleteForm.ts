// What: removes a form for good, and loads the forms again. A toast says whether it worked.
// Why: "Verwijderen" in the ⋯ menu of an open form on "Berichten › Formulieren", for spam or for someone who asks; its
// dialog only asks, the page removes the form.
// Use: const deleteForm = useDeleteForm(); deleteForm.mutate(form, { onSuccess: () => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

import { formsQuery } from './loadForms';
import type { FormMessage } from './loadForms';

const deleteForm = async (form: FormMessage): Promise<void> => {
	const { error } = await getSupabase()
		.from('form_messages')
		.delete()
		.eq('id', form.id);

	if (error) {
		throw error;
	}
};

export const useDeleteForm = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: deleteForm,
		// The toast shows as soon as the form is gone; the save stays pending until the forms have loaded again.
		onSuccess: (_data, form) => {
			notify({ title: `Het bericht van ${form.name} is verwijderd.` });

			return queryClient.invalidateQueries({ queryKey: formsQuery().queryKey });
		},
		onError: () => notify({
			type: 'error',
			title: 'Verwijderen lukte niet. Probeer het opnieuw.',
		}),
	});
};
