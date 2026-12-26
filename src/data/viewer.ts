// Who is signed in and what they may open: their members row, their internal roles and my_access() (the access per
// module that the database works out from their rank and roles). The dashboard's layout loads this once and keeps it
// while you move between pages, so the menu, the header and every page (through useDashboard) agree on what you may
// open.

import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import { buildViewerMap } from '@/lib/dashboardModules';
import { getRoleLabel, getTeamGroup, RANK_LABELS } from '@/lib/ranksAndRoles';
import type { Database } from '@/types/database.types';
import type { IconName } from '@/types/shapeNames';
import type { ButtonProps, DashboardMenuProps } from '@/types/shapes';

type DashboardMember = DashboardMenuProps['member'];

// A link at the foot of the menu, under Help.
export type DashboardLink = {
	// The visible text ("Handboek").
	label: string;
	// Where it goes.
	url: string;
	// The icon before the text.
	icon: IconName;
};

// One module of the dashboard (Start, Evenementen, Cons, Apps, Leden, Geld, Inhoud, Berichten, Beheer, and Jij).
export type DashboardModule = {
	// The module as the database names it ('money'), to find it by.
	key: ModuleKey;
	// The name in the menu ("Geld").
	label: string;
	// The icon before the name.
	icon: IconName;
	// Where the module opens: the url of its first page, or of the module itself when it has no pages (Start).
	url: string;
	// What the signed-in member may do in it (see Access). A module with 'none' is left out of the menu.
	access: Access;
	// Its pages, in menu order. Start, Cons and Apps have none: an empty list.
	pages: ModulePage[];
	// Whether something new waits in it for the viewer, shown as a red dot on its row and on its tab, or on the menu's
	// tab when it has no tab of its own. Which counts set it is in src/modules/dashboard/data/menuCounts.ts. Defaults to
	// false.
	hasNews?: boolean;
	// Where the icon stands on the buttons of its pages: after the words ('end') or before them ('start'). Defaults to
	// the dashboard's own side (DASHBOARD_BUTTONS).
	buttonIconPosition?: ButtonProps['iconPosition'];
};

// A module as the database names it ('money' for Geld).
export type ModuleKey = Database['public']['Enums']['dashboard_module'];

// One page of a module, such as Declaraties under Geld.
export type ModulePage = {
	// The name in the menu, the breadcrumb and the tabs ("Declaraties").
	label: string;
	// The icon of the page, beside its name in the search (⌘K).
	icon: IconName;
	// Where the page is ("/dashboard/geld/declaraties/"). A detail under it (one declaration) has a longer url that
	// starts with this one, so the page stays marked while you look at the detail.
	url: string;
	// How many things wait on the page, beside its name. Leave it out when nothing waits.
	count?: number;
	// The page is in the menu but not one of the tabs under the title on a tablet and a phone, such as a page without
	// a screen yet. Defaults to false.
	isMenuOnly?: boolean;
	// Addresses outside this page's own url whose screens belong under it, as details of this page (the plan form
	// belongs under "Concepten"). Defaults to none.
	otherUrls?: string[];
};

// The modules and pages the viewer sees, plus the full map with their access, for finding a page they may not open.
export type ViewerMap = {
	modules: DashboardModule[];
	ownModule: DashboardModule;
	help: DashboardLink[];
	allModules: DashboardModule[];
	// What the viewer may do per module ('events': 'edit'), for a page that shows the buttons that change a module only
	// with edit access. Hiding a button protects nothing; the database refuses the change to anyone without edit access.
	access: Record<ModuleKey, Access>;
	// Whether the viewer has the list of their notifications, behind the bell: everyone with a rank above Lid or an
	// internal role, the two things the database works their access out from. A Lid without a role has none: their
	// notifications are about their own events, and each one's push opens that event. The menu gives them the button to
	// their own card in its place, and a red dot on "Evenementen" until they open the event a notification is about.
	hasNotificationList: boolean;
	// The addresses the viewer may not open although they have their module: "Melding versturen" in Apps for everyone
	// but the Oyabun. isClosedToViewer closes each of them and every address under it.
	closedUrls: string[];
};

// What the signed-in member may do in a module: change things (edit), only look (read), or nothing (none). It comes
// from their rank and internal roles; the database enforces it, the menu only follows it.
export type Access = 'edit' | 'read' | 'none';

// An internal role as the database names it ('treasurer' for "Penningmeester").
export type InternalRole = Database['public']['Enums']['internal_role'];

// A rank from Discord ('head_yakuza' for hoofd yakuza).
export type Rank = Database['public']['Enums']['member_rank'];

// A role of "Beheer › Rollen" as its page's ?id= names it: a rank from Discord ('yakuza') or an internal role
// ('editor'). The two never share a name.
export type RoleKey = Rank | InternalRole;

// The groups of the team, each named after what it does: the leaders (oyabun, hoofd yakuza), the moderators
// (yakuza, trial yakuza), the event team (event manager, stand-staff) and the site (redacteur, web-developer).
export type TeamGroup = 'leadership' | 'moderation' | 'events' | 'site';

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

	const [memberResult, accessResult] = await Promise.all([
		supabase
			.from('members')
			.select('id, display_name, discord_name, discord_handle, discord_avatar_url, rank, created_at')
			.eq('auth_user_id', session.user.id)
			.single()
			.throwOnError(),
		supabase.rpc('my_access', undefined, { get: true }).throwOnError(),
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
	const isOyabun = row.rank === 'oyabun';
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
			isOyabun,
			isWebDeveloper,
			teamGroup: getTeamGroup(row.rank, roles) as TeamGroup | undefined,
			avatarUrl,
		},
		map: buildViewerMap({
			access,
			rank: row.rank,
			hasInternalRole: roles.length > 0,
			isOyabun,
			isWebDeveloper,
		}) as ViewerMap,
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
