// What: reads the team for the TeamGrid block from the roles: one card per person, with the role under it and the group
// it stands in, and keeps what the editor wrote under each card ("Waar ze voor zijn"). loadTeamPeople gives the same
// people on their own, for the faces on the card of Over DAC in the menu bar.
// Why: the site is built ahead of time, so the team shows who has which rank at the build; the page editor's preview
// reads the same in the browser. team_members() gives the cards, because the build (anon) may not read the members
// table.
// Use: `load: loadTeam` in contentBlocks.ts. Once per page, the site and the preview run
// `const fill = await loadTeam(supabase);`, then `fill(block.props)` for each TeamGrid block.
// `const team = await loadTeamPeople(supabase);` for the people alone.

import type { SupabaseClient } from '@supabase/supabase-js';

import type { BlockLoader } from '@/lib/pageVersion';
import type { MemberCardProps, MemberCardRank } from '@/materials/components/MemberCard/MemberCard';
import type { Database } from '@/types/database.types';

import type { TeamGroup, TeamPerson, TeamGridProps } from './TeamGrid';

type Rank = Database['public']['Enums']['member_rank'];

type TeamRow = Database['public']['Functions']['team_members']['Returns'][number];

// How a rank shows in the team: its card, the name on the card, the role under the card and its group.
type RankInTeam = {
	card: MemberCardRank;
	cardLabel: string;
	role: string;
	group?: TeamGroup;
};

const RANKS_IN_TEAM: Record<Rank, RankInTeam> = {
	member: {
		card: 'member',
		cardLabel: 'Lid',
		role: 'Lid',
	},
	stand_staff: {
		card: 'stand-staff',
		cardLabel: 'Standcrew',
		role: 'Stand-staff',
		group: 'events',
	},
	event_manager: {
		card: 'event-manager',
		cardLabel: 'Eventmanager',
		role: 'Event manager',
		group: 'events',
	},
	trial_yakuza: {
		card: 'trial-yakuza',
		cardLabel: 'Trial yakuza',
		role: 'Trial yakuza',
		group: 'moderation',
	},
	yakuza: {
		card: 'yakuza',
		cardLabel: 'Yakuza',
		role: 'Yakuza',
		group: 'moderation',
	},
	head_yakuza: {
		card: 'head-yakuza',
		cardLabel: 'Hoofd yakuza',
		role: 'Hoofd yakuza',
		group: 'leadership',
	},
	oyabun: {
		card: 'oyabun',
		cardLabel: 'Oyabun',
		role: 'Oyabun',
		group: 'leadership',
	},
};

// One person of the team as their card shows them. A member or stand-staff who writes or builds the site stands in
// "De site", with that role under their card (a redacteur's card can be a stand-staff card); everyone else stands in
// the group of their rank.
const toTeamPerson = (row: TeamRow): TeamPerson => {
	const rank = RANKS_IN_TEAM[row.rank];
	const isSitePerson = (row.rank === 'member' || row.rank === 'stand_staff') && row.site_roles.length > 0;
	const card: MemberCardProps = {
		rank: rank.card,
		rankLabel: rank.cardLabel,
		name: row.name,
		handle: `@${row.handle}`,
		favoriteAnime: row.favourite_anime ?? '',
		visits: row.visits,
		// The photo on their card; without one (or when they keep theirs hidden) the card shows Amelia.
		photoUrl: row.photo_url ?? undefined,
	};

	if (isSitePerson) {
		return {
			card,
			role: row.site_roles.includes('web_developer') ? 'Web-developer' : 'Redacteur',
			group: 'site',
		};
	}

	return {
		card,
		role: rank.role,
		group: rank.group,
	};
};

// The team with what the editor wrote under each card. The editor sets "Waar ze voor zijn" per person; those points
// stay with the person by their Discord handle. Someone new in the team gets the points of a person with the same
// rank, until the editor writes their own.
const addResponsibilities = (team: TeamPerson[], stored: TeamPerson[]): TeamPerson[] => team.map((person) => {
	const samePerson = stored.find((storedPerson) => storedPerson.card.handle === person.card.handle);
	const sameRank = stored.find((storedPerson) => storedPerson.card.rank === person.card.rank);

	return {
		...person,
		responsibilities: (samePerson ?? sameRank)?.responsibilities,
	};
});

// The team as their cards show them, the highest rank first.
export const loadTeamPeople = async (supabase: SupabaseClient<Database>): Promise<TeamPerson[]> => {
	const { data, error } = await supabase.rpc('team_members');

	if (error) {
		throw error;
	}

	return data.map(toTeamPerson);
};

export const loadTeam: BlockLoader = async (supabase) => {
	const team = await loadTeamPeople(supabase);

	return (props) => {
		// What the editor stored in the block: the TeamGrid block's own props, as JSON.
		const { items = [] } = props as unknown as TeamGridProps;

		return { items: addResponsibilities(team, items) };
	};
};
