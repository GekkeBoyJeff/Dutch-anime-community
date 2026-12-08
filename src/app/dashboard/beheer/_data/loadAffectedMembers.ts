// What: loads who a change of one cell of the access table affects: how many members, and the faces of the first five.
// Why: the dialog before "Opslaan" on "Beheer › Rollen" shows it per change. A rank's cell affects everyone with an
// account and that rank; an internal role's cell everyone with that role.
// Use: const affected = await loadAffectedMembers(cell);

import { getSupabase } from '@/lib/supabase';
import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';

import type { AccessCell } from './loadAccessCells';

// Who one change affects: their count and the first few faces.
export type AffectedMembers = {
	count: number;
	people: AvatarProps[];
};

// How many faces the dialog shows per change.
const FACES = 5;

const toPerson = (member: { discord_avatar_url: string | null }): AvatarProps => ({
	src: member.discord_avatar_url ?? undefined,
});

export const loadAffectedMembers = async (cell: AccessCell): Promise<AffectedMembers> => {
	const supabase = getSupabase();

	if (cell.rank) {
		const { data, count, error } = await supabase
			.from('members')
			.select('discord_avatar_url', { count: 'exact' })
			.eq('rank', cell.rank)
			.not('auth_user_id', 'is', null)
			.limit(FACES);

		if (error) {
			throw error;
		}

		return {
			count: count ?? 0,
			people: data.map(toPerson),
		};
	}

	if (!cell.internalRole) {
		throw new Error('A cell of the access table has a rank or an internal role.');
	}

	const { data, count, error } = await supabase
		.from('member_internal_roles')
		.select('member:members!member_internal_roles_member_id_fkey(discord_avatar_url)', { count: 'exact' })
		.eq('internal_role', cell.internalRole)
		.limit(FACES);

	if (error) {
		throw error;
	}

	return {
		count: count ?? 0,
		people: data.map((held) => toPerson(held.member)),
	};
};
