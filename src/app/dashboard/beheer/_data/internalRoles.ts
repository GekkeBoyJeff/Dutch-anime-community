// The internal roles (penningmeester, redacteur, web developer …): who holds which, finding a member to give one to,
// giving one and taking one away. The database checks who may give or take which role (RLS on member_internal_roles),
// logs every step and sends the member a notification.

import { keepPreviousData, queryOptions } from '@tanstack/react-query';

import { buildMemberNameFilter } from '@/data/members/buildMemberNameFilter';
import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import type { InternalRole } from '@/lib/access/internalRoles';
import { getRoleLabel } from '@/lib/access/internalRoles';
import { cleanSearch } from '@/lib/cleanSearch';
import type { Rank } from '@/lib/dashboardModules';


import { loadAccessCells } from './access';
import type { AccessCell } from './access';

// One role held by one member.
export type RoleHolder = {
	memberId: number;
	name: string;
	avatarUrl?: string;
	rank: Rank;
	role: InternalRole;
	grantedAt: string;
};

// A member the search found.
type FoundMember = {
	id: number;
	name: string;
	rank: Rank;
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

// How many people the search shows.
const FOUND_LIMIT = 5;

const loadInternalRoles = async (): Promise<LoadedInternalRoles> => {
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
	queryKey: ['manage', 'internal-roles'],
	queryFn: loadInternalRoles,
});

// Up to five members with an account whose name, Discord name or handle holds what was typed: only a member with an
// account can sign in to use a role. A search of fewer than two letters finds nobody.
const searchMembersWithAccount = async (search: string): Promise<FoundMember[]> => {
	if (search.length < 2) {
		return [];
	}

	const { data } = await getSupabase()
		.from('members')
		.select('id, display_name, discord_name, rank')
		.not('auth_user_id', 'is', null)
		.or(buildMemberNameFilter(search))
		.order('discord_name')
		.limit(FOUND_LIMIT)
		.throwOnError();

	return data.map((member) => ({
		id: member.id,
		name: member.display_name ?? member.discord_name,
		rank: member.rank,
	}));
};

// The members found for "Wie" in the dialog "Interne rol geven". What was typed is cleaned before it goes into the
// key; while the next search loads, the dialog keeps the members it showed, so the choices do not flicker away.
export const memberWithAccountSearchQuery = (query: string) => {
	const search = cleanSearch(query);

	return queryOptions({
		queryKey: ['members', 'with-account', search],
		queryFn: () => searchMembersWithAccount(search),
		placeholderData: keepPreviousData,
	});
};

// Gives a member an internal role: "Rol geven" in the dialog on "Beheer › Interne rollen". The toast says so when they
// already have it.
export const useGiveRole = () => useSave({
	save: (grant: RoleGrant) => getSupabase().from('member_internal_roles').insert({
		member_id: grant.member.id,
		internal_role: grant.role,
	}).throwOnError(),
	success: (grant) => `${grant.member.name} is nu ${getRoleLabel(grant.role).toLowerCase()}.`,
	// 23505: they already have this role.
	failure: (error, grant) => ('code' in error && error.code === '23505'
		? `${grant.member.name} is al ${getRoleLabel(grant.role).toLowerCase()}.`
		: 'Niet gegeven. Probeer het opnieuw.'),
	refresh: [['manage']],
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
	failure: (error) => ('code' in error && error.code === '23514'
		? 'Dit is je eigen toegang tot Beheer. Die haal je niet weg.'
		: 'Niet afgehaald. Probeer het opnieuw.'),
	refresh: [['manage']],
});
