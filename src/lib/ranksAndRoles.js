// What: who someone is in the dashboard: their rank, their internal roles, a role of Beheer (a rank or an internal
// role), the access levels, and the group of the team they stand in, with the Dutch name of each.
// Why: the menu, Beheer, the member card and Het team all write them, so they say the same thing everywhere.
// Use: RANK_LABELS[member.rank]; getRoleName('head_yakuza') → "Hoofd yakuza"; ACCESS_LABELS[access] → "Bewerken"

import type { Access, InternalRole, Rank, RoleKey, TeamGroup } from '@/data/viewer';
import type { IconMarkTone, IconName } from '@/types/shapes';

// The ranks as the dashboard writes them: under the member's name in the menu, on the member card, in the header of
// Jij.
export const RANK_LABELS: Record<Rank, string> = {
	member: 'Lid',
	stand_staff: 'Stand-staff',
	event_manager: 'Event manager',
	trial_yakuza: 'Trial yakuza',
	yakuza: 'Yakuza',
	head_yakuza: 'Hoofd yakuza',
	oyabun: 'Oyabun',
};

// One internal role as Beheer shows it.
type InternalRoleEntry = {
	key: InternalRole;
	// Its name, as a title ("Penningmeester").
	label: string;
	icon: IconName;
	// The colour of its tile under "Wat een interne rol geeft".
	tone: IconMarkTone;
	// What it gives, in a sentence, under "Wat een interne rol geeft".
	description: string;
	// What it gives, in a word or two, on its choice in "Interne rol geven".
	short: string;
};

// The three internal roles, in the order Beheer lists them.
export const INTERNAL_ROLES: InternalRoleEntry[] = [
	{
		key: 'editor',
		label: 'Redacteur',
		icon: 'layers',
		tone: 'purple',
		description: 'Inhoud, Evenementen en Cons bewerken; pagina’s ter goedkeuring',
		short: 'Inhoud, Evenementen, Cons',
	},
	{
		key: 'treasurer',
		label: 'Penningmeester',
		icon: 'euro',
		tone: 'yellow',
		description: 'Geld bewerken',
		short: 'Geld',
	},
	{
		key: 'web_developer',
		label: 'Web-developer',
		icon: 'file',
		tone: 'muted',
		description: 'Pagina’s toevoegen, verwijderen en goedkeuren · alleen de oyabun geeft deze',
		short: 'Pagina’s',
	},
];

// The name of one internal role ("Redacteur").
export const getRoleLabel = (role: InternalRole): string => INTERNAL_ROLES.find((entry) => entry.key === role)?.label ?? role;

// Whether a role, or any text such as the ?id= of a role's page, is a rank rather than an internal role.
export const isRank = (key: string): key is Rank => Object.hasOwn(RANK_LABELS, key);

// The name of any role, a rank ("Hoofd yakuza") or an internal role ("Redacteur").
export const getRoleName = (role: RoleKey): string => (isRank(role) ? RANK_LABELS[role] : getRoleLabel(role));

// The access levels from least to most, as the database orders them, to compare two: a lower index is less access.
export const ACCESS_ORDER: Access[] = ['none', 'read', 'edit'];

// The access levels as Beheer writes them.
export const ACCESS_LABELS: Record<Access, string> = {
	edit: 'Bewerken',
	read: 'Lezen',
	none: 'Geen toegang',
};

// The groups in the order they stand on Het team.
export const TEAM_GROUPS: TeamGroup[] = ['leadership', 'moderation', 'events', 'site'];

// The name of each group, on Het team and at the foot of a member card. The groups follow the roles, so their names
// are written here, not in the page editor.
export const TEAM_GROUP_TITLES: Record<TeamGroup, string> = {
	leadership: 'De leiding',
	moderation: 'De moderatie',
	events: 'Events en de stand',
	site: 'De site',
};

// The roles of each group, in the order Het team lists them: its ranks from the highest, and in "De site" the internal
// roles of whoever writes or builds the site. The treasurer is not in a group.
export const TEAM_GROUP_ROLES: Record<TeamGroup, RoleKey[]> = {
	leadership: ['oyabun', 'head_yakuza'],
	moderation: ['yakuza', 'trial_yakuza'],
	events: ['event_manager', 'stand_staff'],
	site: ['editor', 'web_developer'],
};

// Someone stands in the group of their rank, also when they write or build the site as well ("Ook redacteur" on Het
// team). A member without a rank in the team who writes or builds the site stands in "De site"; any other member in
// none. Het team, the member card of someone in the team, and their own card on Jij and Start all decide it here.
// Someone has a group exactly when the database counts them in the team (private.is_in_team(), which team_members()
// uses), so the two must change together.
export const getTeamGroup = (rank: Rank, roles: InternalRole[]): TeamGroup | undefined => {
	const rankGroup = TEAM_GROUPS.find((group) => TEAM_GROUP_ROLES[group].includes(rank));

	if (rankGroup) {
		return rankGroup;
	}

	if (roles.some((role) => TEAM_GROUP_ROLES.site.includes(role))) {
		return 'site';
	}

	return undefined;
};
