// What: reads the team from the roles for the blocks that show it (TeamCollageHeader and TeamList): one person each,
// with their member card, the group they stand in, their role and the roles of the site they hold besides it.
// loadTeamPeople gives the same people on their own, and loadTeamFaces the first five faces for a card in the menu bar
// that asks for them (hasTeamFaces), the same people Het team shows.
// Why: the site is built ahead of time, so the team shows who has which rank at the build; the page editor's preview
// reads the same in the browser. team_members() gives the people, because the build (anon) may not read the members
// table. What a person wrote about themselves under "Jij › Gegevens" comes with them; what each role does is written
// in the page editor, in TeamList.
// Use: `load: loadTeam` in contentBlocks.ts. Once per page, the site and the preview run
// `const fill = await loadTeam(supabase);`, then `fill(block.props)` for each block that shows the team.
// `const team = await loadTeamPeople(supabase);` for the people alone;
// `const teamFaces = await loadTeamFaces(supabase);` with the menu bar, at the build and in the preview.

import type { SupabaseClient } from '@supabase/supabase-js';

import { getRoleName } from '@/lib/access/internalRoles';
import type { InternalRole, RoleKey } from '@/lib/access/internalRoles';
import type { BlockLoader } from '@/lib/content/pageVersion';
import { RANK_LABELS } from '@/lib/dashboardModules';
import { getTeamGroup, TEAM_GROUP_TITLES } from '@/lib/members/getTeamGroup';
import type { TeamGroup } from '@/lib/members/getTeamGroup';
import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import type { MemberCardProps, MemberCardRank } from '@/materials/components/MemberCard/MemberCard';
import type { Database } from '@/types/database.types';

type TeamRow = Database['public']['Functions']['team_members']['Returns'][number];

// One person of the team, as the blocks that show the team get them.
export type TeamPerson = {
	// Their member card: face, name, username, rank, what they wrote about themselves and their group at its foot.
	card: MemberCardProps;
	// The group they stand in.
	group: TeamGroup;
	// Their role in the team: their rank ('oyabun'), or for someone in "De site" their internal role ('editor').
	roleKey: RoleKey;
	// The name of that role: 'Oyabun', 'Redacteur'.
	role: string;
	// The roles of the site they hold besides it ('editor'), shown as "Ook redacteur". Defaults to none.
	extraRoles: InternalRole[];
};

// The role someone has in the team. Someone in "De site" has no rank in the team, so their role is the site role they
// hold, the web developer's first; everyone else has the role of their rank.
const getRoleKey = (row: TeamRow, group: TeamGroup): RoleKey => {
	if (group !== 'site') {
		return row.rank;
	}

	return row.site_roles.includes('web_developer') ? 'web_developer' : 'editor';
};

// One person of the team as the blocks show them, in their group (getTeamGroup).
const toTeamPerson = (row: TeamRow): TeamPerson | undefined => {
	const group = getTeamGroup(row.rank, row.site_roles);

	// team_members() gives only people who are in the team, and they all have a group; this keeps TypeScript sure of it.
	if (!group) {
		return undefined;
	}

	const roleKey = getRoleKey(row, group);

	return {
		card: {
			// The database writes ranks with an underscore (head_yakuza), the card with a hyphen (head-yakuza).
			rank: row.rank.replace('_', '-') as MemberCardRank,
			rankLabel: RANK_LABELS[row.rank],
			name: row.name,
			handle: `@${row.handle}`,
			favoriteAnime: row.favourite_anime ?? '',
			visits: row.visits,
			teamGroup: TEAM_GROUP_TITLES[group],
			// The photo on their card; without one (or when they keep theirs hidden) the card shows Amelia.
			photoUrl: row.photo_url ?? undefined,
			// What they wrote about themselves under "Jij › Gegevens". The function gives null when they wrote nothing.
			about: row.about ?? undefined,
		},
		group,
		roleKey,
		role: getRoleName(roleKey),
		extraRoles: row.site_roles.filter((role) => role !== roleKey),
	};
};

// The team as the blocks show them, the highest rank first.
export const loadTeamPeople = async (supabase: SupabaseClient<Database>): Promise<TeamPerson[]> => {
	const { data } = await supabase.rpc('team_members').throwOnError();
	const people: TeamPerson[] = [];

	for (const row of data) {
		const person = toTeamPerson(row);

		if (person) {
			people.push(person);
		}
	}

	return people;
};

export const loadTeam: BlockLoader = async (supabase) => {
	const team = await loadTeamPeople(supabase);

	return () => ({ items: team });
};

// The card has room for one row of five faces; the whole team is one click away, on Het team.
const MOST_FACES = 5;

// Each person's photo from their member card, or Amelia for whoever has none or keeps theirs hidden (Avatar shows her).
export const loadTeamFaces = async (supabase: SupabaseClient<Database>): Promise<AvatarProps[]> => {
	const team = await loadTeamPeople(supabase);
	const shown = team.slice(0, MOST_FACES);

	return shown.map((person) => ({
		src: person.card.photoUrl,
	}));
};
