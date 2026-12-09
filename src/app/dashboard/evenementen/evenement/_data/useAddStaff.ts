// What: puts someone on a con's staff, and loads the events again. A toast says whether it worked.
// Why: "Staff toevoegen" on a con's "Staff" tab; the dialog only picks the person, the tab adds them. A member who is
// added gets a notification (trigger notify_new_staff) and picks their own blocks; a name the event team plans in.
// Use: const addStaff = useAddStaff(); addStaff.mutate({ eventId, person }, { onSuccess: () => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

import { toStaffRow } from '../../_data/toStaffRow';
import type { PickedStaff } from '../../_parts/AddStaffDialog';

// The con, and who is added to its staff.
type StaffAddition = {
	eventId: number;
	person: PickedStaff;
};

const addStaff = async ({ eventId, person }: StaffAddition): Promise<void> => {
	const { error } = await getSupabase().from('staff').insert(toStaffRow(eventId, person));

	if (error) {
		throw error;
	}
};

export const useAddStaff = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: addStaff,
		// The toast shows as soon as the person is added; the save stays pending until the con has loaded again.
		onSuccess: (_data, { person }) => {
			notify({
				title: person.memberId === undefined
					? `${person.name} staat in de staff, zonder blokken. Plan de blokken in het rooster.`
					: `${person.name} staat in de staff. Die krijgt een melding en kiest zelf blokken.`,
			});

			return queryClient.invalidateQueries({ queryKey: ['events'] });
		},
		onError: () => notify({
			title: 'Toevoegen lukte niet. Probeer het opnieuw.',
			type: 'error',
		}),
	});
};
