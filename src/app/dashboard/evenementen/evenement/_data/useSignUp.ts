// What: signs the signed-in member up for an event, or puts them on its waiting list when it is full, and loads the
// events again. Its answer is where they ended up. A toast says when it is the waiting list, or when it failed.
// Why: "Aanmelden" and "Op de wachtlijst" on an event's page. The database decides who gets a spot (sign_up), so two
// people can never take the last one together.
// Use: const signUp = useSignUp(); signUp.mutate(eventId, { onSuccess: (status) => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';
import type { Database } from '@/types/database.types';

type SignupStatus = Database['public']['Enums']['signup_status'];

const signUp = async (eventId: number): Promise<SignupStatus> => {
	const { data, error } = await getSupabase().rpc('sign_up', { target_event: eventId });

	if (error) {
		throw error;
	}

	return data;
};

// A spot shows in its own sheet ("Je staat erop!"), which the page opens; the waiting list only in a toast.
export const useSignUp = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: signUp,
		// The toast shows as soon as the member is on the list; the save stays pending until the event has loaded again,
		// with its address for those with a spot.
		onSuccess: (status) => {
			if (status !== 'signed_up') {
				notify({ title: 'Je staat op de wachtlijst. Komt er een plek vrij, dan krijg je een melding en 24 uur om hem te nemen.' });
			}

			return queryClient.invalidateQueries({ queryKey: ['events'] });
		},
		onError: () => notify({
			title: 'Aanmelden lukte niet. Probeer het opnieuw.',
			type: 'error',
		}),
	});
};
