// What: takes the spot offered to the signed-in member from the waiting list, and loads the events again. A toast says
// when it failed, and why when the 24 hours have passed.
// Why: "Plek nemen" on an event's page. take_offered_spot() refuses once the offer ran out; the spot then went to the
// next in line, so the page loads again after a failure too.
// Use: const takeSpot = useTakeOfferedSpot(); takeSpot.mutate(eventId, { onSuccess: () => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

const takeOfferedSpot = async (eventId: number): Promise<void> => {
	const { error } = await getSupabase().rpc('take_offered_spot', { target_event: eventId });

	if (error) {
		throw error;
	}
};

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
