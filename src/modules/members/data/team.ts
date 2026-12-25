// What: reads the team from the roles for the blocks that show it (TeamCollageHeader and TeamList): one person each,
// with their member card, the group they stand in, their role and the roles of the site they hold besides it.
// loadTeamPeople gives the same people on their own, and loadTeamFaces the first five faces for a card in the menu bar
// that asks for them (hasTeamFaces), the same people Het team shows.
// Why: the site is built ahead of time, so the team shows who has which rank at the build; the page editor's preview
// reads the same in the browser. team_members() gives the people, because the build (anon) may not read the members
// table. What a person wrote about themselves under "Jij › Gegevens" comes with them; what each role does is written
// in the page editor, in TeamList.
// Use: `load: loadTeam` in contentBlocks.js. Once per page, the site and the preview run
// `const fill = await loadTeam(supabase);`, then `fill(block.props)` for each block that shows the team.
// `const team = await loadTeamPeople(supabase);` for the people alone;
// `const teamFaces = await loadTeamFaces(supabase);` with the menu bar, at the build and in the preview.

import type { SupabaseClient } from '@supabase/supabase-js';

import type { InternalRole, RoleKey, TeamGroup } from '@/data/viewer';
import { getRoleName, getTeamGroup, RANK_LABELS, TEAM_GROUP_TITLES } from '@/lib/ranksAndRoles';
import type { BlockLoader } from '@/modules/content/data/sitePages';
import { toCardRank } from '@/modules/members/lib/toCardRank';
import type { Database, Enums } from '@/types/database.types';
import type { AvatarProps } from '@/types/shapes';

// What MemberCard shows of one member; toTeamPerson makes it for the team, and loadOwnCard (ownCard.ts) for a
// member's own card.
export type MemberCardProps = {
	// The rank, which decides how the card looks.
	rank: MemberCardRank;
	// The rank as it is written on the card, e.g. "Lid" or "Hoofd yakuza".
	rankLabel: string;
	// The member's name as it shows on the card.
	name: string;
	// The Discord handle, with the @.
	handle: string;
	// The favourite anime, as long as the member likes.
	favoriteAnime: string;
	// How many times the card was scanned at the DAC stand.
	visits: number;
	// The group of the team the member is in, e.g. 'De moderatie'. It stands at the foot as "In het team" in place of
	// the visits: someone in the team is at the stand to work. Defaults to none, which shows the visits.
	teamGroup?: string;
	// The photo the member picked for their card: their Discord photo. Without it (no Discord photo, or they keep theirs
	// hidden) the card shows Amelia.
	photoUrl?: string;
	// The supporter tier, if the member ever gave on Ko-fi.
	tier?: MemberCardTier;
	// The card's own code (the member's card_token), drawn as the QR code on the back, which the stand scans.
	cardToken?: string;
	// What the member wrote about themselves under "Jij › Gegevens", on the back of a card without its code: someone's
	// card on Het team. Without it that back says they wrote nothing yet. A card with its code shows the QR code there.
	about?: string;
	// The empty card of the login page, that signing in fills: the words in grey and no photo. Defaults to false.
	isEmpty?: boolean;
	// The size (see MemberCardSize): l, or m, which is m on a phone and l from the tablet width up. Defaults to l.
	size?: MemberCardSize;
	// A card you can play with: it tilts towards the pointer with a light over it, and turns around in 3D when you
	// drag it, tap it, press the arrow keys or the switch below it. Only where the card itself is the subject.
	// Defaults to false.
	isInteractive?: boolean;
	// Lets an interactive card turn round: by dragging, a tap, the arrow keys and the switch. Off, it only tilts towards
	// the pointer with the light over it, for a card that is not the visitor's own: its back is the member's scan code.
	// Defaults to true.
	canTurn?: boolean;
	// The side that shows. When it changes, the card turns to it: the back, while someone writes what stands there. A card
	// that can be turned starts on it. Defaults to the front.
	side?: MemberCardSide;
	// The angle in degrees an interactive card swings in from when it appears: 90 or -90 starts it on its edge, and the
	// spring of a turn brings it to its front. Without 3D it is there at once.
	turnIn?: number;
	// Shows "Voorkant" and "Achterkant" under an interactive card, as in the large view. Without it the card itself
	// is the stop for the keyboard (the arrow keys turn it). Defaults to false.
	hasSideSwitch?: boolean;
	// A short line under an interactive card that says it can be turned, e.g. "Sleep om je kaart te draaien".
	// Without it there is no line.
	dragHint?: string;
	// A short line under an interactive card while its back shows, in place of dragHint, e.g. "Scherm op vol licht,
	// zodat de scanner hem leest". Without it dragHint stays.
	backHint?: string;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

// The ranks of DAC, which decide the card's colour, pattern and frame (the rank colours in theme.scss). Members
// are light beige; the event team (stand staff, event manager) has its own colours; a trial yakuza, a moderator in
// training, is light purple; the moderators (yakuza) are dark purple with a silver frame, and the two leads (hoofd
// yakuza, oyabun) get gold.
export type MemberCardRank =
	| 'member'
	| 'stand-staff'
	| 'event-manager'
	| 'trial-yakuza'
	| 'yakuza'
	| 'head-yakuza'
	| 'oyabun';

// The two sides of the card: the front with the member, the back with the QR code.
export type MemberCardSide = 'front' | 'back';

// The two sizes of the card: l on every screen; m smaller on a phone, so a card fits beside the margins, and l from the
// tablet width up, where there is room. Each has its own type, so a card is never scaled.
export type MemberCardSize = 'l' | 'm';

// The supporter tiers, from the total someone ever gave on Ko-fi, from small to large: Shatei silver, Kaikei gold,
// Kyoudai opal, with the name in gold foil and the emblem in gold.
export type MemberCardTier = Enums<'supporter_tier'>;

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
	const group = getTeamGroup(row.rank, row.site_roles) as TeamGroup | undefined;

	// team_members() gives only people who are in the team, and they all have a group; this keeps TypeScript sure of it.
	if (!group) {
		return undefined;
	}

	const roleKey = getRoleKey(row, group);

	return {
		card: {
			rank: toCardRank(row.rank),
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
	const { data } = await supabase.rpc('team_members', undefined, { get: true }).throwOnError();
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
