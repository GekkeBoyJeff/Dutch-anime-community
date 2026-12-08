// What: takes an internal role away from a member, and loads everything in "Beheer" again. A toast says whether it
// worked, or that the role is the viewer's own access to Beheer.
// Why: "Afhalen" on "Beheer › Interne rollen"; its dialog only asks, the page takes the role away. The database checks
// who may take which role (RLS on member_internal_roles) and logs the step.
// Use: const removeRole = useRemoveRole(); removeRole.mutate(holder, { onSuccess: () => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getRoleLabel } from '@/lib/internalRoles';
import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

import type { RoleHolder } from './loadInternalRoles';

// Thrown when the database refuses because the role is the viewer's own access to Beheer, so the toast says that.
class OwnManageAccessError extends Error {}

const removeRole = async (holder: RoleHolder): Promise<void> => {
	const { data, error } = await getSupabase()
		.from('member_internal_roles')
		.delete()
		.eq('member_id', holder.memberId)
		.eq('internal_role', holder.role)
		.select('member_id');

	// 23514 is Postgres's "check violation": the database refused because this role is what gives you your own access
	// to Beheer.
	if (error?.code === '23514') {
		throw new OwnManageAccessError(error.message);
	}

	if (error) {
		throw error;
	}

	// RLS hides a row you may not delete, so nothing deleted is a refusal too.
	if (data.length === 0) {
		throw new Error('The role was not taken away: RLS refused it.');
	}
};

// Taking a role away changes the list, the panel of that role and the log, so everything under 'manage' loads again.
export const useRemoveRole = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: removeRole,
		// The toast shows as soon as the role is taken away; the save stays pending until the list has loaded again.
		onSuccess: (_data, holder) => {
			notify({ title: `${getRoleLabel(holder.role)} afgehaald bij ${holder.name}.` });

			return queryClient.invalidateQueries({ queryKey: ['manage'] });
		},
		onError: (error) => notify({
			type: 'error',
			title: error instanceof OwnManageAccessError
				? 'Dit is je eigen toegang tot Beheer. Die haal je niet weg.'
				: 'Niet afgehaald. Probeer het opnieuw.',
		}),
	});
};
