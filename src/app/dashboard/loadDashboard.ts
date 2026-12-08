// What: loads who is signed in and what they may open: their members row, their internal roles and my_access(), the
// access per module that the database works out from their rank and roles. Returns undefined without a session.
// Why: the dashboard's layout loads this once and keeps it while you move between pages, so the menu, the header and
// every page (through useDashboard) agree on what you may open.
// Use: loadDashboard().then(showLoaded);

import type { OwnMember } from '@/hooks/useDashboard';
import { RANK_LABELS, buildViewerMap } from '@/lib/dashboardModules';
import type { Access, ModuleKey, ViewerMap } from '@/lib/dashboardModules';
import { getSupabase } from '@/lib/supabase';
import type { DashboardMember } from '@/materials/dashboard/DashboardMenu/DashboardMenu';
import type { Database } from '@/types/database.types';

type InternalRole = Database['public']['Enums']['internal_role'];

// What the layout has loaded: nothing yet, the member and their map, or a failure.
export type DashboardLoadState =
	| { status: 'loading' }
	| { status: 'failed' }
	| { status: 'ready'; member: DashboardMember; own: OwnMember; map: ViewerMap };

// The internal roles as the menu writes them after the rank under the member's name ("Yakuza · penningmeester").
const INTERNAL_ROLE_LABELS: Record<InternalRole, string> = {
	editor: 'redacteur',
	treasurer: 'penningmeester',
	web_developer: 'web-developer',
};

export const loadDashboard = async (): Promise<DashboardLoadState | undefined> => {
	const supabase = getSupabase();
	const { data: { session } } = await supabase.auth.getSession();

	if (!session) {
		return undefined;
	}

	const [memberResult, accessResult] = await Promise.all([
		supabase
			.from('members')
			.select('id, display_name, discord_name, discord_handle, discord_avatar_url, rank')
			.eq('auth_user_id', session.user.id)
			.single(),
		supabase.rpc('my_access'),
	]);

	if (memberResult.error || accessResult.error) {
		return { status: 'failed' };
	}

	const rolesResult = await supabase
		.from('member_internal_roles')
		.select('internal_role')
		.eq('member_id', memberResult.data.id);

	if (rolesResult.error) {
		return { status: 'failed' };
	}

	const row = memberResult.data;
	const name = row.display_name ?? row.discord_name;
	const rankLabel = RANK_LABELS[row.rank];
	const avatarUrl = row.discord_avatar_url ?? undefined;
	const roles = rolesResult.data.map((role) => INTERNAL_ROLE_LABELS[role.internal_role]);
	const access = Object.fromEntries(accessResult.data.map((cell) => [cell.module, cell.access])) as Record<ModuleKey, Access>;

	return {
		status: 'ready',
		member: {
			name,
			role: [rankLabel, ...roles].join(' · '),
			avatarUrl,
		},
		own: {
			name,
			handle: `@${row.discord_handle}`,
			rankLabel,
			avatarUrl,
		},
		map: buildViewerMap({
			access,
			rank: row.rank,
		}),
	};
};
