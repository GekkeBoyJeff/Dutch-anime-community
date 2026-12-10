// What: reads the team for the TeamGrid block from the roles: one card per person, with the role under it and the group
// it stands in, and keeps what the editor wrote under each card ("Waar ze voor zijn"). loadTeamPeople gives the same
// people on their own, and loadTeamFaces the first five faces for a card in the menu bar that asks for them
// (hasTeamFaces), the same people Het team shows.
// Why: the site is built ahead of time, so the team shows who has which rank at the build; the page editor's preview
// reads the same in the browser. team_members() gives the cards, because the build (anon) may not read the members
// table.
// Use: `load: loadTeam` in contentBlocks.ts. Once per page, the site and the preview run
// `const fill = await loadTeam(supabase);`, then `fill(block.props)` for each TeamGrid block.
// `const team = await loadTeamPeople(supabase);` for the people alone;
// `const teamFaces = await loadTeamFaces(supabase);` with the menu bar, at the build and in the preview.

import type { SupabaseClient } from '@supabase/supabase-js';

import { getCardBannerUrl } from '@/data/members/cardBanners';
import type { BlockLoader } from '@/lib/content/pageVersion';
import { getTeamGroup } from '@/lib/members/getTeamGroup';
import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import type { MediaProps } from '@/materials/basics/Media/Media';
import type { MemberCardProps, MemberCardRank } from '@/materials/components/MemberCard/MemberCard';
import type { TeamPerson, TeamGridProps } from '@/materials/contentBlocks/TeamGrid/TeamGrid';
import type { Database } from '@/types/database.types';

type Rank = Database['public']['Enums']['member_rank'];

type TeamRow = Database['public']['Functions']['team_members']['Returns'][number];

// How a rank shows in the team: its card, the name on the card and the role under the card.
type RankInTeam = {
	card: MemberCardRank;
	cardLabel: string;
	role: string;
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
	},
	event_manager: {
		card: 'event-manager',
		cardLabel: 'Eventmanager',
		role: 'Event manager',
	},
	trial_yakuza: {
		card: 'trial-yakuza',
		cardLabel: 'Trial yakuza',
		role: 'Trial yakuza',
	},
	yakuza: {
		card: 'yakuza',
		cardLabel: 'Yakuza',
		role: 'Yakuza',
	},
	head_yakuza: {
		card: 'head-yakuza',
		cardLabel: 'Hoofd yakuza',
		role: 'Hoofd yakuza',
	},
	oyabun: {
		card: 'oyabun',
		cardLabel: 'Oyabun',
		role: 'Oyabun',
	},
};

// One person of the team as their card shows them, in their group (getTeamGroup). Someone in "De site" has their site
// role under their card (a redacteur's card can be a stand-staff card); everyone else the role of their rank.
const toTeamPerson = (row: TeamRow, media: MediaProps | undefined): TeamPerson => {
	const rank = RANKS_IN_TEAM[row.rank];
	const group = getTeamGroup(row.rank, row.site_roles);
	const card: MemberCardProps = {
		rank: rank.card,
		rankLabel: rank.cardLabel,
		name: row.name,
		handle: `@${row.handle}`,
		favoriteAnime: row.favourite_anime ?? '',
		visits: row.visits,
		// The photo on their card; without one (or when they keep theirs hidden) the card shows Amelia.
		photoUrl: row.photo_url ?? undefined,
		// What they wrote about themselves, for the back of their card. The function gives null when they wrote nothing.
		about: row.about ?? undefined,
	};

	if (group === 'site') {
		return {
			card,
			role: row.site_roles.includes('web_developer') ? 'Web-developer' : 'Redacteur',
			group,
			media,
		};
	}

	return {
		card,
		role: rank.role,
		group,
		media,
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

	return data.map((row) => {
		// team_members() gives the banner's path only when it is switched on. The bucket card-banners is public.
		const banner = row.banner_path
			? { src: getCardBannerUrl(supabase, row.banner_path) }
			: undefined;

		return toTeamPerson(row, banner);
	});
};

export const loadTeam: BlockLoader = async (supabase) => {
	const team = await loadTeamPeople(supabase);

	return (props) => {
		// What the editor stored in the block: the TeamGrid block's own props, as JSON.
		const { items = [] } = props as unknown as TeamGridProps;

		return { items: addResponsibilities(team, items) };
	};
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
