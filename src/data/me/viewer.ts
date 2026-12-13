// Who is signed in and what they may open: their members row, their internal roles, my_access() (the access per module
// that the database works out from their rank and roles) and whether they may use a mailbox. The dashboard's layout
// loads this once and keeps it while you move between pages, so the menu, the header and every page (through
// useDashboard) agree on what you may open.

import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import { getRoleLabel } from '@/lib/access/internalRoles';
import type { InternalRole } from '@/lib/access/internalRoles';
import { RANK_LABELS, buildViewerMap } from '@/lib/dashboardModules';
import type { Access, ModuleKey, Rank, ViewerMap } from '@/lib/dashboardModules';
import { getTeamGroup } from '@/lib/members/getTeamGroup';
import type { TeamGroup } from '@/lib/members/getTeamGroup';
import type { DashboardMember } from '@/materials/dashboard/DashboardMenu/DashboardMenu';

// The signed-in member: as the header of "Jij" shows them, and their member id, rank, roles and team group, which every
// page that loads the member's own things or decides what they may do takes from here instead of looking them up
// again.
export type OwnMember = {
	// Their member id, the id of their row in members.
	id: number;
	// Their name ("Name Surname").
	name: string;
	// Their Discord name with an @ ("@name").
	handle: string;
	// Their rank ("Yakuza").
	rankLabel: string;
	// Their rank as the database names it ('yakuza').
	rank: Rank;
	// When they became a member: the moment their members row was made, for "Lid sinds" under "Jij".
	joinedAt: string;
	// Their internal roles ('web_developer'); most members have none.
	roles: InternalRole[];
	// Whether they are the Oyabun, the rank that alone gives and takes the role of web developer.
	isOyabun: boolean;
	// Whether they hold the internal role of web developer, who approves the site's pages.
	isWebDeveloper: boolean;
	// The group of the team they stand in, from their rank and their roles (getTeamGroup). Defaults to none: not in
	// the team.
	teamGroup?: TeamGroup;
	// Their Discord photo. Without it Amelia shows.
	avatarUrl?: string;
};

// The signed-in member, as the menu and the pages show them, and the modules they may open.
export type LoadedViewer = {
	member: DashboardMember;
	own: OwnMember;
	map: ViewerMap;
};

// The signed-in member, their map of modules, and null without a session.
const loadViewer = async (): Promise<LoadedViewer | null> => {
	const supabase = getSupabase();
	const { data: { session } } = await supabase.auth.getSession();

	if (!session) {
		return null;
	}

	const [memberResult, accessResult, mailboxResult] = await Promise.all([
		supabase
			.from('members')
			.select('id, display_name, discord_name, discord_handle, discord_avatar_url, rank, created_at')
			.eq('auth_user_id', session.user.id)
			.single()
			.throwOnError(),
		supabase.rpc('my_access').throwOnError(),
		// RLS shows only the mailboxes the member may use, so any row means "Mail" is theirs.
		supabase.from('mailboxes').select('id', {
			count: 'exact',
			head: true,
		}).throwOnError(),
	]);

	const rolesResult = await supabase
		.from('member_internal_roles')
		.select('internal_role')
		.eq('member_id', memberResult.data.id)
		.throwOnError();

	const row = memberResult.data;
	const name = row.display_name ?? row.discord_name;
	const rankLabel = RANK_LABELS[row.rank];
	const avatarUrl = row.discord_avatar_url ?? undefined;
	const roles = rolesResult.data.map((held) => held.internal_role);
	const isWebDeveloper = roles.includes('web_developer');
	// After the rank under the member's name, in lower case: "Yakuza · penningmeester".
	const roleLabels = roles.map((role) => getRoleLabel(role).toLowerCase());
	const access = Object.fromEntries(accessResult.data.map((cell) => [cell.module, cell.access])) as Record<ModuleKey, Access>;

	return {
		member: {
			name,
			role: [rankLabel, ...roleLabels].join(' · '),
			avatarUrl,
		},
		own: {
			id: row.id,
			name,
			handle: `@${row.discord_handle}`,
			rankLabel,
			rank: row.rank,
			joinedAt: row.created_at,
			roles,
			isOyabun: row.rank === 'oyabun',
			isWebDeveloper,
			teamGroup: getTeamGroup(row.rank, roles),
			avatarUrl,
		},
		map: buildViewerMap({
			access,
			rank: row.rank,
			hasInternalRole: roles.length > 0,
			canUseMail: (mailboxResult.count ?? 0) > 0,
			isWebDeveloper,
		}),
	};
};

// The signed-in member and their map, for the layout; null without a session. It loads once, when the dashboard opens
// (behind its copy from the device, loadViewerAfterRestore in src/data/dashboardCache.ts), and never by itself after
// that (staleTime 'static'): the layout keeps it while you move between pages, and only its "Opnieuw proberen" loads it
// again. A save that refreshes ['me'] passes it by too: refetchQueries skips a static query.
export const viewerQuery = () => queryOptions({
	queryKey: ['me', 'viewer'],
	queryFn: loadViewer,
	staleTime: 'static',
});
