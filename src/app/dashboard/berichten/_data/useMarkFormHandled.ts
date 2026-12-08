// What: marks a form handled, or open again, and loads the forms again. A toast says whether it worked.
// Why: "Afgehandeld" under an open form on "Berichten › Formulieren", and "Terug naar open" in its ⋯ menu.
// Use: const markHandled = useMarkFormHandled(); markHandled.mutate({ form, isHandled: true });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

import { formsQuery } from './loadForms';
import type { FormMessage } from './loadForms';

// Which form, and whether it is handled from now on or open again.
type FormHandling = {
	form: FormMessage;
	isHandled: boolean;
};

const markFormHandled = async ({ form, isHandled }: FormHandling): Promise<void> => {
	const { error } = await getSupabase()
		.from('form_messages')
		.update({ handled_at: isHandled ? new Date().toISOString() : null })
		.eq('id', form.id);

	if (error) {
		throw error;
	}
};

export const useMarkFormHandled = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: markFormHandled,
		// The toast shows as soon as the form is saved; the save stays pending until the forms have loaded again.
		onSuccess: (_data, { form, isHandled }) => {
			notify({ title: isHandled ? `${form.name} staat als afgehandeld.` : `${form.name} staat weer open.` });

			return queryClient.invalidateQueries({ queryKey: formsQuery().queryKey });
		},
		onError: () => notify({
			type: 'error',
			title: 'Dat lukte niet. Probeer het opnieuw.',
		}),
	});
};
