// What: loads every internal role that is held, with its member, and the whole access table, as a query.
// Why: "Beheer › Interne rollen" lists who holds which role, and reads the access table to say what each role gives and
// what taking one away does.
// Use: const internalRoles = useQuery(internalRolesQuery());

import { queryOptions } from '@tanstack/react-query';

import type { Rank } from '@/lib/dashboardModules';
import type { InternalRole } from '@/lib/internalRoles';
import { getSupabase } from '@/lib/supabase';

import { loadAccessCells } from '../../_data/loadAccessCells';
import type { AccessCell } from '../../_data/loadAccessCells';

// One role held by one member.
export type RoleHolder = {
	memberId: number;
	name: string;
	avatarUrl?: string;
	rank: Rank;
	role: InternalRole;
	grantedAt: string;
};

// Everything the page shows: who holds which role, oldest first, and the access table.
export type LoadedInternalRoles = {
	holders: RoleHolder[];
	cells: AccessCell[];
};

const loadInternalRoles = async (): Promise<LoadedInternalRoles> => {
	const [holdersResult, cells] = await Promise.all([
		getSupabase()
			.from('member_internal_roles')
			.select('internal_role, granted_at, member:members!member_internal_roles_member_id_fkey(id, display_name, discord_name, discord_avatar_url, rank)')
			.order('granted_at'),
		loadAccessCells(),
	]);

	if (holdersResult.error) {
		throw holdersResult.error;
	}

	return {
		holders: holdersResult.data.map((held) => ({
			memberId: held.member.id,
			name: held.member.display_name ?? held.member.discord_name,
			avatarUrl: held.member.discord_avatar_url ?? undefined,
			rank: held.member.rank,
			role: held.internal_role,
			grantedAt: held.granted_at,
		})),
		cells,
	};
};

// The roles under ['manage', 'internal-roles'], so a save in "Beheer" loads them again.
export const internalRolesQuery = () => queryOptions({
	queryKey: ['manage', 'internal-roles'],
	queryFn: loadInternalRoles,
});
