// What: takes someone off a con's staff, and loads the events again. A toast says whether it worked.
// Why: "Uit de staff" in the ⋯ menu of a person on a con's "Staff" tab; the dialog only asks, the tab removes. They
// leave the roster and "Meenemen" too: their entries and things go with their staff row.
// Use: const removeStaff = useRemoveStaff(); removeStaff.mutate(person, { onSuccess: () => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { ConventionStaff } from '@/lib/loadConvention';
import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

const removeStaff = async (person: ConventionStaff): Promise<void> => {
	const { error } = await getSupabase().from('staff').delete().eq('id', person.id);

	if (error) {
		throw error;
	}
};

export const useRemoveStaff = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: removeStaff,
		// The toast shows as soon as the person is off the staff; the save stays pending until the con has loaded again.
		onSuccess: (_data, person) => {
			notify({ title: `${person.name} staat niet meer in de staff.` });

			return queryClient.invalidateQueries({ queryKey: ['events'] });
		},
		onError: () => notify({
			title: 'Weghalen lukte niet. Probeer het opnieuw.',
			type: 'error',
		}),
	});
};
