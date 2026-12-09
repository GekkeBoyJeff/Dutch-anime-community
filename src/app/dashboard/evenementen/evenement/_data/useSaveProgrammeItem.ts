// What: adds a part to an event's programme, or changes one, and loads the events again. A toast says whether it
// worked.
// Why: "Onderdeel toevoegen" and "Aanpassen" on an event's "Programma"; the dialog only asks, the card saves.
// Use: const saveItem = useSaveProgrammeItem(); saveItem.mutate({ id, eventId, fields }, { onSuccess: () => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

// The columns of a part that the dialog fills in.
type ProgrammeItemFields = {
	starts_at: string;
	duration_minutes: number | null;
	title: string;
	note: string | null;
	host_member_id: number | null;
};

// A part to save: the id of the one to change, or none for a new one, the event, and its fields.
type ProgrammeItemSave = {
	id?: number;
	eventId: number;
	fields: ProgrammeItemFields;
};

const saveProgrammeItem = async ({ id, eventId, fields }: ProgrammeItemSave): Promise<void> => {
	const { error } = id === undefined
		? await getSupabase().from('programme_items').insert({
			...fields,
			event_id: eventId,
		})
		: await getSupabase().from('programme_items').update(fields).eq('id', id);

	if (error) {
		throw error;
	}
};

export const useSaveProgrammeItem = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: saveProgrammeItem,
		// The toast shows as soon as the part is saved; the save stays pending until the event has loaded again.
		onSuccess: (_data, { id }) => {
			notify({ title: id === undefined ? 'Het onderdeel staat in het programma.' : 'Het onderdeel is aangepast.' });

			return queryClient.invalidateQueries({ queryKey: ['events'] });
		},
		onError: () => notify({
			title: 'Dat lukte niet. Probeer het opnieuw.',
			type: 'error',
		}),
	});
};
