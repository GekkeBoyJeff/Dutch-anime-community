// Signing up for an event, cancelling, and taking a spot that was offered. The database decides who gets a spot
// (sign_up), so two people can never take the last one together; a spot that frees up is offered to the first who
// waits, for 24 hours.

import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { LoadedEvent } from '@/lib/loadEvents';
import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';
import type { Enums } from '@/types/database.types';

import { useSave } from '../../_data/useSave';

const signUp = async (eventId: number): Promise<Enums<'signup_status'>> => {
	const { data } = await getSupabase().rpc('sign_up', { target_event: eventId }).throwOnError();

	return data;
};

// Signs the member up: "Aanmelden" on an event's page. When it is full they land on the waiting list, and the toast
// says so; it returns where they stand.
export const useSignUp = () => useSave({
	save: signUp,
	success: (_eventId, status) => (status === 'signed_up'
		? undefined
		: 'Je staat op de wachtlijst. Komt er een plek vrij, dan krijg je een melding en 24 uur om hem te nemen.'),
	failure: 'Aanmelden lukte niet. Probeer het opnieuw.',
	refresh: [['events']],
});

// Takes the member off the list; answers the name of who is offered the spot, or nothing when nobody waits.
const cancelSignup = async (loadedEvent: LoadedEvent): Promise<string> => {
	const { data } = await getSupabase().rpc('cancel_signup', { target_event: loadedEvent.event.id }).throwOnError();

	return data;
};

// Takes the member off the list: "Afmelden", or leaving the waiting list or an offered spot. What the toast says
// follows where they stood, and who the spot goes to next (what cancel_signup returns).
export const useCancelSignup = () => useSave({
	save: cancelSignup,
	success: ({ ownStatus }, nextInLine) => {
		if (ownStatus === 'waitlist') {
			return 'Je staat niet meer op de wachtlijst.';
		}

		if (ownStatus === 'offered') {
			return nextInLine ? `De plek gaat naar ${nextInLine}.` : 'Je hebt de plek laten gaan.';
		}

		return nextInLine ? `Je bent afgemeld. ${nextInLine} krijgt 24 uur om je plek te nemen.` : 'Je bent afgemeld.';
	},
	failure: 'Afmelden lukte niet. Probeer het opnieuw.',
	refresh: [['events']],
});

const takeOfferedSpot = async (eventId: number): Promise<void> => {
	await getSupabase().rpc('take_offered_spot', { target_event: eventId }).throwOnError();
};

// Takes the spot offered from the waiting list: "Plek nemen" on an event's page. take_offered_spot() refuses once the 24
// hours have passed and the spot went to the next in line, so the event loads again after a failure too.
export const useTakeOfferedSpot = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: takeOfferedSpot,
		// The save stays pending until the event has loaded again, with its address.
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ['events'] }),
		// 23514 is Postgres's check_violation, which take_offered_spot raises when the 24 hours have passed.
		onError: (error) => {
			notify({
				title: 'code' in error && error.code === '23514'
					? 'De 24 uur zijn voorbij. De plek ging naar de volgende op de wachtlijst.'
					: 'De plek nemen lukte niet. Probeer het opnieuw.',
				type: 'error',
			});

			return queryClient.invalidateQueries({ queryKey: ['events'] });
		},
	});
};
