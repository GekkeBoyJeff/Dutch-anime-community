// What: takes the signed-in member off an event's list: their spot, their place on the waiting list, or a spot offered
// to them; then loads the events again. A toast says what happened, and who gets the spot now.
// Why: "Afmelden", "Van de wachtlijst af" and "Laat maar" on an event's page. cancel_signup() offers a freed spot to
// the first who waits in the same step, and answers their name.
// Use: const cancelSignup = useCancelSignup(); cancelSignup.mutate(loadedEvent, { onSuccess: () => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { LoadedEvent } from '@/lib/loadEvents';
import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

// Takes the member off the list; answers the name of who is offered the spot, or nothing when nobody waits.
const cancelSignup = async (loadedEvent: LoadedEvent): Promise<string> => {
	const { data, error } = await getSupabase().rpc('cancel_signup', { target_event: loadedEvent.event.id });

	if (error) {
		throw error;
	}

	return data;
};

export const useCancelSignup = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: cancelSignup,
		// What the toast says follows where the member stood before: on the waiting list, offered a spot, or with a spot.
		// The save stays pending until the event has loaded again.
		onSuccess: (nextInLine, { ownStatus }) => {
			if (ownStatus === 'waitlist') {
				notify({ title: 'Je staat niet meer op de wachtlijst.' });
			} else if (ownStatus === 'offered') {
				notify({ title: nextInLine ? `De plek gaat naar ${nextInLine}.` : 'Je hebt de plek laten gaan.' });
			} else {
				notify({ title: nextInLine ? `Je bent afgemeld. ${nextInLine} krijgt 24 uur om je plek te nemen.` : 'Je bent afgemeld.' });
			}

			return queryClient.invalidateQueries({ queryKey: ['events'] });
		},
		onError: () => notify({
			title: 'Afmelden lukte niet. Probeer het opnieuw.',
			type: 'error',
		}),
	});
};
