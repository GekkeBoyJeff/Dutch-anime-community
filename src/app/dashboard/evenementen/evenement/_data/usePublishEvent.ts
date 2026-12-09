// What: publishes a draft event, so it goes on the site and in the agenda, and loads the events again. A toast says
// whether it worked.
// Why: "Publiceren" on a draft's page; the dialog only asks, the page publishes. Publishing tells whoever has
// notifications for events switched on (a trigger in the database).
// Use: const publish = usePublishEvent(); publish.mutate(eventId, { onSuccess: () => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

const publishEvent = async (eventId: number): Promise<void> => {
	const { error } = await getSupabase().from('events').update({ status: 'published' }).eq('id', eventId);

	if (error) {
		throw error;
	}
};

export const usePublishEvent = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: publishEvent,
		// The toast shows as soon as the event is published; the save stays pending until the events have loaded again.
		onSuccess: () => {
			notify({ title: 'Gepubliceerd. Het staat op de site en in de agenda.' });

			return queryClient.invalidateQueries({ queryKey: ['events'] });
		},
		onError: () => notify({
			title: 'Publiceren lukte niet. Probeer het opnieuw.',
			type: 'error',
		}),
	});
};
