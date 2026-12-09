// What: opens a con's roster again until a chosen moment, so the staff picks and changes its own blocks again; then
// loads the events again. A toast says whether it worked.
// Why: "Weer openzetten" on a con's "Rooster" tab, once the roster is fixed; the dialog only asks for the moment, the
// tab saves it.
// Use: const reopenRoster = useReopenRoster(); reopenRoster.mutate({ eventId, until }, { onSuccess: () => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { formatDate } from '@/lib/formatDates';
import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

// The con, and until when its staff signs up again.
type RosterReopening = {
	eventId: number;
	until: Date;
};

const reopenRoster = async ({ eventId, until }: RosterReopening): Promise<void> => {
	const { error } = await getSupabase()
		.from('conventions')
		.update({ signup_closes_at: until.toISOString() })
		.eq('event_id', eventId);

	if (error) {
		throw error;
	}
};

export const useReopenRoster = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: reopenRoster,
		// The toast shows as soon as the roster is open; the save stays pending until the con has loaded again.
		onSuccess: (_data, { until }) => {
			notify({ title: `De staff kiest weer zelf, tot ${formatDate(until, 'weekdayDayTime')}.` });

			return queryClient.invalidateQueries({ queryKey: ['events'] });
		},
		onError: () => notify({
			title: 'Openzetten lukte niet. Probeer het opnieuw.',
			type: 'error',
		}),
	});
};
