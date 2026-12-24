// The internal roles (penningmeester, redacteur, web developer …): who holds which, giving one and taking one away. The
// database checks who may give or take which role (RLS on member_internal_roles), logs every step and sends the member
// a notification.

import { queryOptions } from '@tanstack/react-query';

import { hasErrorCode } from '@/data/hasErrorCode';
import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import { getRoleLabel } from '@/lib/ranksAndRoles';
import type { InternalRole, Rank } from '@/lib/ranksAndRoles';
import type { AccessCell } from '@/modules/access/data/access';
import { loadAccessCells } from '@/modules/access/data/access';
import type { FoundMember } from '@/modules/members/data/memberSearches';

// One role held by one member.
export type RoleHolder = {
	memberId: number;
	name: string;
	avatarUrl?: string;
	rank: Rank;
	role: InternalRole;
	grantedAt: string;
};

// A role to give: to whom, as the dialog found them, and which role.
export type RoleGrant = {
	member: FoundMember;
	role: InternalRole;
};

// Everything "Interne rollen" shows: who holds which role, oldest first, and the access table.
export type LoadedInternalRoles = {
	holders: RoleHolder[];
	cells: AccessCell[];
};

// Who holds which role, with their rank, and the access table: what "Interne rollen" shows, and what the pages of
// "Beheer › Rollen" count with (how many have a role, who keeps access through another role).
export const loadInternalRoles = async (): Promise<LoadedInternalRoles> => {
	const [holders, cells] = await Promise.all([
		getSupabase()
			.from('member_internal_roles')
			.select('internal_role, granted_at, member:members!member_internal_roles_member_id_fkey(id, display_name, discord_name, discord_avatar_url, rank)')
			.order('granted_at')
			.throwOnError(),
		loadAccessCells(),
	]);

	return {
		holders: holders.data.map((held) => ({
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

// Who holds which role, and the access table to say what each role gives and what taking one away does, for
// "Beheer › Interne rollen".
export const internalRolesQuery = () => queryOptions({
	queryKey: ['access', 'internal-roles'],
	queryFn: loadInternalRoles,
});

// Gives a member an internal role: "Rol geven" in the dialog on "Beheer › Interne rollen". The toast says so when they
// already have it.
export const useGiveRole = () => useSave({
	save: (grant: RoleGrant) => getSupabase().from('member_internal_roles').insert({
		member_id: grant.member.id,
		internal_role: grant.role,
	}).throwOnError(),
	success: (grant) => `${grant.member.name} is nu ${getRoleLabel(grant.role).toLowerCase()}.`,
	// 23505: they already have this role.
	failure: (error, grant) => (hasErrorCode(error, '23505')
		? `${grant.member.name} is al ${getRoleLabel(grant.role).toLowerCase()}.`
		: 'Niet gegeven. Probeer het opnieuw.'),
	refresh: [['access']],
});

// Takes an internal role away: "Afhalen" on "Beheer › Interne rollen". The toast says so when it is the viewer's own
// access to "Beheer".
export const useRemoveRole = () => useSave({
	save: async (holder: RoleHolder) => {
		const { data } = await getSupabase()
			.from('member_internal_roles')
			.delete()
			.eq('member_id', holder.memberId)
			.eq('internal_role', holder.role)
			.select('member_id')
			.throwOnError();

		// RLS hides a row you may not delete, so nothing deleted is a refusal too.
		if (data.length === 0) {
			throw new Error('The role was not taken away: RLS refused it.');
		}
	},
	success: (holder) => `${getRoleLabel(holder.role)} afgehaald bij ${holder.name}.`,
	// 23514: the database refuses to take away your own access to "Beheer".
	failure: (error) => (hasErrorCode(error, '23514')
		? 'Dit is je eigen toegang tot Beheer. Die haal je niet weg.'
		: 'Niet afgehaald. Probeer het opnieuw.'),
	refresh: [['access']],
});
