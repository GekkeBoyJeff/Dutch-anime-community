// Who is signed in and what they may open: their members row, their internal roles, my_access() (the access per module
// that the database works out from their rank and roles) and whether they may use a mailbox. The dashboard's layout
// loads this once and keeps it while you move between pages, so the menu, the header and every page (through
// useDashboard) agree on what you may open.

import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import type { OwnMember } from '@/hooks/useDashboard';
import { getRoleLabel } from '@/lib/access/internalRoles';
import { RANK_LABELS, buildViewerMap } from '@/lib/dashboardModules';
import type { Access, ModuleKey, ViewerMap } from '@/lib/dashboardModules';
import { getTeamGroup } from '@/lib/members/getTeamGroup';
import type { DashboardMember } from '@/materials/dashboard/DashboardMenu/DashboardMenu';

// The signed-in member, as the menu and the pages show them, and the modules they may open.
export type LoadedDashboard = {
	member: DashboardMember;
	own: OwnMember;
	map: ViewerMap;
};

// The signed-in member, their map of modules, and null without a session.
const loadDashboard = async (): Promise<LoadedDashboard | null> => {
	const supabase = getSupabase();
	const { data: { session } } = await supabase.auth.getSession();

	if (!session) {
		return null;
	}

	const [memberResult, accessResult, mailboxResult] = await Promise.all([
		supabase
			.from('members')
			.select('id, display_name, discord_name, discord_handle, discord_avatar_url, rank')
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
			roles,
			teamGroup: getTeamGroup(row.rank, roles),
			avatarUrl,
		},
		map: buildViewerMap({
			access,
			rank: row.rank,
			canUseMail: (mailboxResult.count ?? 0) > 0,
			isWebDeveloper: roles.includes('web_developer'),
		}),
	};
};

// The signed-in member and their map, for the layout; null without a session. It loads once, when the dashboard opens,
// and never by itself after that (staleTime 'static'): the layout keeps it while you move between pages, and only its
// "Opnieuw proberen" loads it again.
export const dashboardQuery = () => queryOptions({
	queryKey: ['dashboard'],
	queryFn: loadDashboard,
	staleTime: 'static',
});
