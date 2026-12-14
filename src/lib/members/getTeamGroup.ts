// What: the group of the team someone stands in, from their rank and their roles; the name of each group; and the roles
// each group holds.
// Why: Het team puts people in these groups and says what each role does, and the member card of someone in the team
// says their group at its foot, also their own card on Jij and Start. All of them must decide it the same way. Someone
// has a group exactly when the database counts them in the team (private.is_in_team(), which team_members() and the
// banner uploads use), so the two must change together.
// Use: const group = getTeamGroup(member.rank, member.roles); const title = group && TEAM_GROUP_TITLES[group];

import type { InternalRole, RoleKey } from '@/lib/access/internalRoles';
import type { Rank } from '@/lib/dashboardModules';

// The groups of the team, each named after what it does: the leaders (oyabun, hoofd yakuza), the moderators
// (yakuza, trial yakuza), the event team (event manager, stand-staff) and the site (redacteur, web-developer).
export type TeamGroup = 'leadership' | 'moderation' | 'events' | 'site';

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
// none.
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
