// Signing up for an event, cancelling, and taking a spot that was offered. The database decides who gets a spot
// (sign_up), so two people can never take the last one together; a spot that frees up is offered to the first who
// waits, for 24 hours.

import { hasErrorCode } from '@/data/hasErrorCode';
import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import type { LoadedEvent } from '@/modules/events/data/events';
import type { Enums } from '@/types/database.types';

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

// Takes the member off the list; answers whether the spot went to the next on the waiting list. Never to whom: who goes
// is for the event team, and anyone with a Discord account can cancel.
const cancelSignUp = async (loadedEvent: LoadedEvent): Promise<boolean> => {
	const { data } = await getSupabase().rpc('cancel_signup', { target_event: loadedEvent.event.id }).throwOnError();

	return data;
};

// Takes the member off the list: "Afmelden", or leaving the waiting list or an offered spot. What the toast says
// follows where they stood, and whether the spot went to the next on the waiting list (what cancel_signup returns).
export const useCancelSignUp = () => useSave({
	save: cancelSignUp,
	success: ({ ownStatus }, isPassedOn) => {
		if (ownStatus === 'waitlist') {
			return 'Je staat niet meer op de wachtlijst.';
		}

		if (ownStatus === 'offered') {
			return isPassedOn ? 'De plek gaat naar de volgende op de wachtlijst.' : 'Je hebt de plek laten gaan.';
		}

		return isPassedOn ? 'Je bent afgemeld. Wie bovenaan de wachtlijst staat, krijgt 24 uur om je plek te nemen.' : 'Je bent afgemeld.';
	},
	failure: 'Afmelden lukte niet. Probeer het opnieuw.',
	refresh: [['events']],
});

const takeOfferedSpot = async (eventId: number): Promise<void> => {
	await getSupabase().rpc('take_offered_spot', { target_event: eventId }).throwOnError();
};

// Takes the spot offered from the waiting list: "Plek nemen" on an event's page. take_offered_spot() refuses once the 24
// hours have passed and the spot went to the next in line, so the event loads again after a failure too.
export const useTakeOfferedSpot = () => useSave({
	save: takeOfferedSpot,
	// 23514 is Postgres's check_violation, which take_offered_spot raises when the 24 hours have passed.
	failure: (error) => (hasErrorCode(error, '23514')
		? 'De 24 uur zijn voorbij. De plek ging naar de volgende op de wachtlijst.'
		: 'De plek nemen lukte niet. Probeer het opnieuw.'),
	refresh: [['events']],
	refreshAfterFailure: true,
});
