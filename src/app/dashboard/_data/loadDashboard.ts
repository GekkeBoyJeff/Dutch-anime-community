// What: loads who is signed in and what they may open: their members row, their internal roles, my_access() (the
// access per module that the database works out from their rank and roles) and whether they may use a mailbox.
// Returns undefined without a session, and throws when the database answers with an error.
// Why: the dashboard's layout loads this once and keeps it while you move between pages, so the menu, the header and
// every page (through useDashboard) agree on what you may open.
// Use: const loaded = await loadDashboard();

import type { OwnMember } from '@/hooks/useDashboard';
import { RANK_LABELS, buildViewerMap } from '@/lib/dashboardModules';
import type { Access, ModuleKey, ViewerMap } from '@/lib/dashboardModules';
import { getTeamGroup } from '@/lib/getTeamGroup';
import { getRoleLabel } from '@/lib/internalRoles';
import { getSupabase } from '@/lib/supabase';
import type { DashboardMember } from '@/materials/dashboard/DashboardMenu/DashboardMenu';

// The signed-in member, as the menu and the pages show them, and the modules they may open.
export type LoadedDashboard = {
	member: DashboardMember;
	own: OwnMember;
	map: ViewerMap;
};

export const loadDashboard = async (): Promise<LoadedDashboard | undefined> => {
	const supabase = getSupabase();
	const { data: { session } } = await supabase.auth.getSession();

	if (!session) {
		return undefined;
	}

	const [memberResult, accessResult, mailboxResult] = await Promise.all([
		supabase
			.from('members')
			.select('id, display_name, discord_name, discord_handle, discord_avatar_url, rank')
			.eq('auth_user_id', session.user.id)
			.single(),
		supabase.rpc('my_access'),
		// RLS shows only the mailboxes the member may use, so any row means "Mail" is theirs.
		supabase.from('mailboxes').select('id', {
			count: 'exact',
			head: true,
		}),
	]);

	if (memberResult.error) {
		throw memberResult.error;
	}

	if (accessResult.error) {
		throw accessResult.error;
	}

	if (mailboxResult.error) {
		throw mailboxResult.error;
	}

	const rolesResult = await supabase
		.from('member_internal_roles')
		.select('internal_role')
		.eq('member_id', memberResult.data.id);

	if (rolesResult.error) {
		throw rolesResult.error;
	}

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
