// What: saves the changed cells of the access table together through save_module_access(), and loads everything in
// "Beheer" again. A toast says whether it worked.
// Why: "Opslaan" in the dialog on "Beheer › Rollen"; the dialog only asks, the page saves. The database refuses a cell
// that may not change (private.fixed_access()), whatever the screen shows, and writes each change in the log.
// Use: const saveAccess = useSaveAccess(); saveAccess.mutate(changes, { onSuccess: () => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

import type { AccessChange } from '../_parts/SaveAccessDialog';

const saveAccess = async (changes: AccessChange[]): Promise<void> => {
	const { error } = await getSupabase().rpc('save_module_access', {
		changes: changes.map((change) => ({
			id: change.cell.id,
			access: change.to,
		})),
	});

	if (error) {
		throw error;
	}
};

// The table, what a role gives on "Interne rollen" and the log all change, so everything under 'manage' loads again.
export const useSaveAccess = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: saveAccess,
		// The toast shows as soon as the access is saved; the save stays pending until the table has loaded again.
		onSuccess: () => {
			notify({ title: 'Toegang opgeslagen. Het geldt meteen.' });

			return queryClient.invalidateQueries({ queryKey: ['manage'] });
		},
		onError: () => notify({
			type: 'error',
			title: 'Niet opgeslagen. Probeer het opnieuw.',
		}),
	});
};
