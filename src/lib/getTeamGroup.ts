// What: the group of the team someone stands in, from their rank and their roles, and the name of each group.
// Why: Het team puts people in these groups, and the member card of someone in the team says their group at its foot,
// also their own card on Jij and Start. Both must decide it the same way. Someone has a group exactly when the
// database counts them in the team (private.is_in_team(), which team_members() and the banner uploads use), so the two
// must change together.
// Use: const group = getTeamGroup(member.rank, member.roles); const title = group && TEAM_GROUP_TITLES[group];

import type { Database } from '@/types/database.types';

type Rank = Database['public']['Enums']['member_rank'];

type InternalRole = Database['public']['Enums']['internal_role'];

// The groups of the team, each named after what it does: the leaders (oyabun, hoofd yakuza), the moderators
// (yakuza, trial yakuza), the event team (event manager, stand-staff) and the site (redacteur, web-developer).
export type TeamGroup = 'leadership' | 'moderation' | 'events' | 'site';

// The name of each group, on its pill on Het team, after the username on a team card and at the foot of a member card.
// The groups follow the roles, so their names are written here, not in the page editor.
export const TEAM_GROUP_TITLES: Record<TeamGroup, string> = {
	leadership: 'De leiding',
	moderation: 'De moderatie',
	events: 'Events en de stand',
	site: 'De site',
};

// The group of each rank. A member is in no group.
const RANK_GROUPS: Record<Rank, TeamGroup | undefined> = {
	member: undefined,
	stand_staff: 'events',
	event_manager: 'events',
	trial_yakuza: 'moderation',
	yakuza: 'moderation',
	head_yakuza: 'leadership',
	oyabun: 'leadership',
};

// The roles that make someone part of the site: who writes for it and who builds it. The treasurer is not in a group.
const SITE_ROLES: InternalRole[] = ['editor', 'web_developer'];

// A member or stand-staff who writes or builds the site stands in "De site" (a redacteur's card can be a stand-staff
// card); everyone else stands in the group of their rank, and a member without a site role in none.
export const getTeamGroup = (rank: Rank, roles: InternalRole[]): TeamGroup | undefined => {
	const isSitePerson = (rank === 'member' || rank === 'stand_staff') && roles.some((role) => SITE_ROLES.includes(role));

	if (isSitePerson) {
		return 'site';
	}

	return RANK_GROUPS[rank];
};
