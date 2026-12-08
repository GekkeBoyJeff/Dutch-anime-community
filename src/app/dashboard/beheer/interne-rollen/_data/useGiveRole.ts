// What: gives a member an internal role, and loads everything in "Beheer" again. A toast says whether it worked, or
// that the member already has that role.
// Why: "Rol geven" in the dialog on "Beheer › Interne rollen"; the dialog only asks, the page gives. The database
// checks who may give which role (RLS on member_internal_roles), logs the step and sends the member a notification.
// Use: const giveRole = useGiveRole(); giveRole.mutate({ member, role }, { onSuccess: () => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { InternalRole } from '@/lib/internalRoles';
import { getRoleLabel } from '@/lib/internalRoles';
import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

import type { FoundMember } from './searchMembersWithAccount';

// A role to give: to whom, as the dialog found them, and which role.
export type RoleGrant = {
	member: FoundMember;
	role: InternalRole;
};

// Thrown when the member already has the role, so the toast says that rather than that it failed.
class RoleAlreadyHeldError extends Error {}

const giveRole = async (grant: RoleGrant): Promise<void> => {
	const { error } = await getSupabase().from('member_internal_roles').insert({
		member_id: grant.member.id,
		internal_role: grant.role,
	});

	// 23505 is Postgres's "unique violation": this member already has this role.
	if (error?.code === '23505') {
		throw new RoleAlreadyHeldError(error.message);
	}

	if (error) {
		throw error;
	}
};

// A new role changes the list, the panel of that role and the log, so everything under 'manage' loads again.
export const useGiveRole = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: giveRole,
		// The toast shows as soon as the role is given; the save stays pending until the list has loaded again.
		onSuccess: (_data, grant) => {
			notify({ title: `${grant.member.name} is nu ${getRoleLabel(grant.role).toLowerCase()}.` });

			return queryClient.invalidateQueries({ queryKey: ['manage'] });
		},
		onError: (error, grant) => notify({
			type: 'error',
			title: error instanceof RoleAlreadyHeldError
				? `${grant.member.name} is al ${getRoleLabel(grant.role).toLowerCase()}.`
				: 'Niet gegeven. Probeer het opnieuw.',
		}),
	});
};
