// The access table: per module and per rank or internal role, one cell with "Bewerken", "Lezen" or no access.
// Everyone with access to "Beheer" reads it; save_module_access() lets only edit access to "Beheer" change it, refuses
// a cell that may not change (private.fixed_access()), whatever the screen shows, and writes each change in the log.

import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import type { AccessChange } from '@/materials/dashboard/access/SaveAccessDialog/SaveAccessDialog';
import type { Tables } from '@/types/database.types';


// One cell of the access table: a rank's or an internal role's access to one module.
export type AccessCell = Tables<'module_access'>;

// Who one change affects: their count and the first few faces.
export type AffectedMembers = {
	count: number;
	people: AvatarProps[];
};

// How many faces the dialog before "Opslaan" shows per change.
const FACES = 5;

// Every cell of the table; "Interne rollen" loads it inside its own loader.
export const loadAccessCells = async () => {
	const { data } = await getSupabase().from('module_access').select('*').throwOnError();

	return data;
};

// The table on "Beheer › Rollen".
export const accessCellsQuery = () => queryOptions({
	queryKey: ['manage', 'access'],
	queryFn: loadAccessCells,
});

const toPerson = (member: { discord_avatar_url: string | null }): AvatarProps => ({
	src: member.discord_avatar_url ?? undefined,
});

// Who a change of one cell affects, for the dialog before "Opslaan": a rank's cell everyone with an account and that
// rank, an internal role's cell everyone with that role. The page awaits it when you click.
export const loadAffectedMembers = async (cell: AccessCell): Promise<AffectedMembers> => {
	const supabase = getSupabase();

	if (cell.rank) {
		const { data, count } = await supabase
			.from('members')
			.select('discord_avatar_url', { count: 'exact' })
			.eq('rank', cell.rank)
			.not('auth_user_id', 'is', null)
			.limit(FACES)
			.throwOnError();

		return {
			count: count ?? 0,
			people: data.map(toPerson),
		};
	}

	if (!cell.internal_role) {
		throw new Error('A cell of the access table has a rank or an internal role.');
	}

	const { data, count } = await supabase
		.from('member_internal_roles')
		.select('member:members!member_internal_roles_member_id_fkey(discord_avatar_url)', { count: 'exact' })
		.eq('internal_role', cell.internal_role)
		.limit(FACES)
		.throwOnError();

	return {
		count: count ?? 0,
		people: data.map((held) => toPerson(held.member)),
	};
};

// Saves the changed cells together: "Opslaan" in the dialog on "Beheer › Rollen". The table, what a role gives on
// "Interne rollen" and the log all change, so everything under 'manage' loads again.
export const useSaveAccess = () => useSave({
	save: (changes: AccessChange[]) => getSupabase().rpc('save_module_access', {
		changes: changes.map((change) => ({
			id: change.cell.id,
			access: change.to,
		})),
	}).throwOnError(),
	success: 'Toegang opgeslagen. Het geldt meteen.',
	failure: 'Niet opgeslagen. Probeer het opnieuw.',
	refresh: [['manage']],
});
