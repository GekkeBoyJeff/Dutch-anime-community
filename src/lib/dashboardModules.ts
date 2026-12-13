// What: the map of the dashboard: every module and its pages, with their names, addresses and order, and where an
// address is in that map (findPlace).
// Why: the menu, the page header and the search all read this one list, so they always agree on what exists and where
// it is. A module is one area of work (Geld, Leden …); its pages are the entries under it in the menu. Which of them
// someone sees comes from their access per module, which the database gives through my_access(). Hiding a module here
// protects nothing: the database refuses the data to anyone without access.
// Use: const map = buildViewerMap(viewer); const { module, page } = findPlace(map.allModules, pathname);

import { AUDIT_LOG_URL, INTERNAL_ROLES_URL, LINKS_URL, ROLES_URL } from '@/lib/access/buildAccessUrls';
import { APPS_URL } from '@/lib/apps/buildAppsUrls';
import { CONS_URL } from '@/lib/cons/buildConsUrls';
import { MEDIA_URL, POSTS_URL, SITE_PAGES_URL } from '@/lib/content/buildContentUrls';
import { DRAFT_EVENTS_URL, EVENTS_URL, OWN_SIGNUPS_URL, PLAN_EVENT_URL, SCANNER_URL } from '@/lib/events/buildEventUrls';
import { NOTIFICATION_SETTINGS_URL, OWN_CARD_URL, OWN_CLAIMS_URL, OWN_DETAILS_URL } from '@/lib/me/buildOwnUrls';
import { BANS_URL, MEMBER_LOG_URL, MEMBERS_URL, TICKETS_URL } from '@/lib/members/buildMemberUrls';
import { CLOSING_URL, FORMS_URL, MAIL_URL, MAILBOXES_URL } from '@/lib/messages/buildMessageUrls';
import { CLAIMS_URL, COSTS_URL, INCOMES_URL, YEAR_OVERVIEW_URL } from '@/lib/money/buildMoneyUrls';
import { PICTIONARY_SCREEN_URL, PICTIONARY_URL } from '@/lib/pictionary/buildPictionaryUrls';
import { SURVEYS_URL } from '@/lib/surveys/buildSurveyUrls';
import type { IconName } from '@/materials/basics/Icon/Icon';
import type { Database } from '@/types/database.types';

// What the signed-in member may do in a module: change things (edit), only look (read), or nothing (none). It comes
// from their rank and internal roles; the database enforces it, the menu only follows it.
export type Access = 'edit' | 'read' | 'none';

// The access levels from least to most, as the database orders them, to compare two: a lower index is less access.
export const ACCESS_ORDER: Access[] = ['none', 'read', 'edit'];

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
	// Whether something new waits in it for the viewer, shown as a red dot on its row and its tab: for a member, a
	// notification about one of their events that they have not opened yet (src/data/menuCounts.ts). Defaults to false.
	hasNews?: boolean;
};

// A link at the foot of the menu, under Help.
export type DashboardLink = {
	// The visible text ("Handboek").
	label: string;
	// Where it goes.
	url: string;
	// The icon before the text.
	icon: IconName;
};

// Where a path is in the dashboard: its module, the page that stays marked, and whether the path is a detail under
// that page (one event, one member) rather than the page itself.
export type DashboardPlace = {
	module?: DashboardModule;
	page?: ModulePage;
	isDetail: boolean;
};

// Where the dashboard starts, and its Start page: the start of every address in it. The database leads a notification
// here when it has no page of its own (private.notify_internal_role_given(), private.send_shift_reminders()).
export const DASHBOARD_URL = '/dashboard/';

// The part of a path that names the page: everything before its query or anchor.
export const getPagePath = (url: string): string => url.split(/[?#]/)[0] ?? url;

// Finds where `currentPath` is: the page (or module without pages) whose url is the longest start of the path. A
// detail ("/dashboard/leden/lid/?id=7") starts with its list's url ("/dashboard/leden/"), so that list is the page
// that stays marked. A page's otherUrls count as its own, for a screen whose address lies elsewhere. The menu and the
// page header both call this, so they can never disagree about where you are.
export const findPlace = (modules: DashboardModule[], currentPath: string): DashboardPlace => {
	const path = getPagePath(currentPath);
	let place: DashboardPlace = { isDetail: false };
	let matchLength = -1;

	for (const dashboardModule of modules) {
		const { pages } = dashboardModule;
		// A module without pages (Start, Cons, Apps) counts as one page, at the module's own url, and an address under it
		// (a convention, a tool that opens from Apps) as its detail. Start claims only its own url: it is at /dashboard/,
		// the start of every path, and would otherwise claim them all.
		if (pages.length === 0) {
			const isUnderModule = dashboardModule.url !== DASHBOARD_URL && path.startsWith(dashboardModule.url);
			const isOwnPath = path === dashboardModule.url || isUnderModule;

			if (isOwnPath && dashboardModule.url.length > matchLength) {
				matchLength = dashboardModule.url.length;
				place = {
					module: dashboardModule,
					isDetail: path !== dashboardModule.url,
				};
			}

			continue;
		}

		for (const page of pages) {
			for (const url of [page.url, ...(page.otherUrls ?? [])]) {
				if (path.startsWith(url) && url.length > matchLength) {
					matchLength = url.length;
					place = {
						module: dashboardModule,
						page,
						isDetail: path !== page.url,
					};
				}
			}
		}
	}

	return place;
};

// Whether the page at `path` opens full screen, without the dashboard's menu and header (fullScreenUrls).
export const isFullScreenPage = (path: string): boolean => {
	const pagePath = getPagePath(path);

	return MODULES.some((entry) => entry.fullScreenUrls?.includes(pagePath));
};

// What the viewer may do in the module with this key ('events'): its access, or none when it is not in their map.
export const getModuleAccess = (modules: DashboardModule[], key: ModuleKey): Access => modules.find((item) => item.key === key)?.access ?? 'none';

// Whether the viewer may change things in the module with this key ('events'), to show the buttons that change it.
// Hiding a button protects nothing; the database refuses the change to anyone without edit access.
export const hasEditAccess = (modules: DashboardModule[], key: ModuleKey): boolean => getModuleAccess(modules, key) === 'edit';

// A module as the database names it ('money' for Geld).
export type ModuleKey = Database['public']['Enums']['dashboard_module'];

// A rank from Discord ('head_yakuza' for hoofd yakuza).
export type Rank = Database['public']['Enums']['member_rank'];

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

// Who looks at the dashboard: what they may do per module, their rank (a few pages depend on the rank, the forms of
// Berichten too), whether they hold an internal role, and what the rest of Berichten depends on: whether they may use
// a mailbox and whether they are a web developer.
export type Viewer = {
	access: Record<ModuleKey, Access>;
	rank: Rank;
	// Whether they hold at least one internal role (editor, treasurer, web developer), which gives access on top of the
	// rank.
	hasInternalRole: boolean;
	// Whether they may use at least one mailbox: one they hold while Bewerken on Berichten lets them, or every mailbox as
	// a web developer.
	canUseMail: boolean;
	isWebDeveloper: boolean;
};

// One page in the map. `shows` leaves a page out for some people, on top of the access to its module. `isMenuOnly`
// keeps it in the menu but out of the tabs under the title on a tablet and a phone. `otherUrls` are addresses
// elsewhere whose screens belong under this page: the menu marks it there, and the breadcrumb names it.
type PageEntry = {
	label: string;
	icon: IconName;
	url: string;
	shows?: (viewer: Viewer) => boolean;
	isMenuOnly?: boolean;
	otherUrls?: string[];
};

// One module in the map. `description` says what it holds, under its name on a role's page in Beheer ("Kosten,
// inkomsten, declaraties, jaaroverzicht"). `getAccess` gives a module whose access is more than its cell in the access
// table; without it, the access is that cell.
export type ModuleEntry = {
	key: ModuleKey;
	label: string;
	icon: IconName;
	description: string;
	url: string;
	getAccess?: (viewer: Viewer) => Access;
	pages: PageEntry[];
	// Addresses in the module that open full screen, without the menu and the header: a tool for the stand or the
	// podium. Defaults to none.
	fullScreenUrls?: string[];
};

// The modules and pages the viewer sees, plus the full map with their access, for finding a page they may not open.
export type ViewerMap = {
	modules: DashboardModule[];
	ownModule: DashboardModule;
	help: DashboardLink[];
	allModules: DashboardModule[];
	// Whether the viewer has the list of their notifications, behind the bell: everyone with a rank above Lid or an
	// internal role, the two things the database works their access out from. A Lid without a role has none: their
	// notifications are about their own events, and each one's push opens that event. The menu gives them the button to
	// their own card in its place, and a red dot on "Evenementen" until they open the event a notification is about.
	hasNotificationList: boolean;
};

// Tickets are conversations with the moderators, so only the moderation ranks see them; an editor or a treasurer
// never does through their internal role.
const MODERATION_RANKS: Rank[] = ['trial_yakuza', 'yakuza', 'head_yakuza', 'oyabun'];

// The site's forms are the Oyabun's alone, as private.can_use_forms() decides in the database. Bewerken on Berichten
// does not give them: it means that someone may hold a mailbox.
const canUseForms = (viewer: Viewer): boolean => viewer.rank === 'oyabun';

// The modules in menu order. Start, Cons and Apps have no pages. A module opens on its first page, so that page has the
// module's url. Details (one event, one member) come later as ?id= on a page's url, because the site is a static
// export. The roles of "Beheer › Rollen" read it too: what each role may do, and a role's row per module.
export const MODULES: ModuleEntry[] = [
	{
		key: 'start',
		label: 'Start',
		icon: 'home',
		description: 'Iedereen heeft Start',
		url: DASHBOARD_URL,
		pages: [],
	},
	{
		key: 'events',
		label: 'Evenementen',
		icon: 'calendar',
		description: 'Evenementen, rooster en staff',
		url: EVENTS_URL,
		pages: [
			{
				label: 'Overzicht',
				icon: 'calendar',
				url: EVENTS_URL,
			},
			{
				label: 'Mijn aanmeldingen',
				icon: 'ticket',
				url: OWN_SIGNUPS_URL,
			},
			{
				label: 'Concepten',
				icon: 'edit',
				url: DRAFT_EVENTS_URL,
				// A draft is an event still being planned, so only those who plan events see the drafts.
				shows: (viewer) => viewer.access.events === 'edit',
				// The plan form makes a new event or changes a draft, so it belongs under "Concepten"
				// ("Evenementen › Concepten › Nieuw evenement"), and is closed to whoever does not see "Concepten".
				otherUrls: [PLAN_EVENT_URL],
			},
		],
		fullScreenUrls: [SCANNER_URL],
	},
	{
		key: 'cons',
		label: 'Cons',
		description: 'Conventies, contacten, Praktisch, edities',
		icon: 'ticket',
		url: CONS_URL,
		pages: [],
	},
	{
		key: 'apps',
		label: 'Apps',
		icon: 'layout-grid',
		description: 'Pictionary en de andere apps voor de stand',
		url: APPS_URL,
		pages: [],
		fullScreenUrls: [PICTIONARY_URL, PICTIONARY_SCREEN_URL],
	},
	{
		key: 'members',
		label: 'Leden',
		icon: 'users',
		description: 'Leden, warns, notities, tickets',
		url: MEMBERS_URL,
		pages: [
			{
				label: 'Iedereen',
				icon: 'users',
				url: MEMBERS_URL,
			},
			{
				label: 'Tickets',
				icon: 'chat',
				url: TICKETS_URL,
				shows: (viewer) => MODERATION_RANKS.includes(viewer.rank),
			},
			{
				label: 'Bans',
				icon: 'ban',
				url: BANS_URL,
			},
			{
				label: 'Logboek',
				icon: 'history',
				url: MEMBER_LOG_URL,
			},
		],
	},
	{
		key: 'money',
		label: 'Geld',
		icon: 'euro',
		description: 'Kosten, inkomsten, declaraties, jaaroverzicht',
		url: COSTS_URL,
		pages: [
			{
				label: 'Kosten',
				icon: 'euro',
				url: COSTS_URL,
			},
			{
				label: 'Inkomsten',
				icon: 'arrow-down',
				url: INCOMES_URL,
			},
			{
				label: 'Declaraties',
				icon: 'file',
				url: CLAIMS_URL,
			},
			{
				label: 'Jaaroverzicht',
				icon: 'list',
				url: YEAR_OVERVIEW_URL,
			},
		],
	},
	{
		key: 'content',
		label: 'Inhoud',
		icon: 'layers',
		description: 'Pagina’s, posts, media, enquêtes',
		url: SITE_PAGES_URL,
		pages: [
			{
				label: 'Pagina’s',
				icon: 'file',
				url: SITE_PAGES_URL,
			},
			{
				label: 'Posts',
				icon: 'edit',
				url: POSTS_URL,
			},
			{
				label: 'Media',
				icon: 'image',
				url: MEDIA_URL,
			},
			{
				label: 'Enquêtes',
				icon: 'list',
				url: SURVEYS_URL,
			},
		],
	},
	{
		key: 'messages',
		label: 'Berichten',
		icon: 'mail',
		description: 'De mail van een mailbox die ze houden',
		url: FORMS_URL,
		// Berichten opens for the forms (the Oyabun) and for the mail of a mailbox someone may use: one they hold, or
		// every mailbox for a web developer. Bewerken on Berichten without a mailbox leaves it out of the menu.
		getAccess: (viewer) => (canUseForms(viewer) || viewer.canUseMail ? 'edit' : 'none'),
		pages: [
			{
				label: 'Formulieren',
				icon: 'chat',
				url: FORMS_URL,
				shows: canUseForms,
			},
			{
				label: 'Mail',
				icon: 'mail',
				url: MAIL_URL,
				shows: (viewer) => viewer.canUseMail,
			},
			{
				label: 'Mailboxen',
				icon: 'settings',
				url: MAILBOXES_URL,
				// Who holds which mailbox is set by the web developers alone.
				shows: (viewer) => viewer.isWebDeveloper,
			},
			{
				label: 'Afsluiting',
				icon: 'edit',
				url: CLOSING_URL,
				// Everyone who answers forms or mail has a closing under their answers.
				shows: (viewer) => canUseForms(viewer) || viewer.canUseMail,
				// Below the desktop width Formulieren and Mail are the tabs, and their pages open it with a button.
				isMenuOnly: true,
			},
		],
	},
	{
		key: 'manage',
		label: 'Beheer',
		icon: 'sliders',
		description: 'Rollen, interne rollen, logboek, koppelingen',
		url: ROLES_URL,
		pages: [
			{
				label: 'Rollen',
				icon: 'shield',
				url: ROLES_URL,
			},
			{
				label: 'Interne rollen',
				icon: 'id-card',
				url: INTERNAL_ROLES_URL,
			},
			{
				label: 'Logboek',
				icon: 'history',
				url: AUDIT_LOG_URL,
			},
			{
				label: 'Koppelingen',
				icon: 'link',
				url: LINKS_URL,
				// It has no screen yet ("Binnenkort"), so it is not one of Beheer's tabs on a tablet and a phone.
				isMenuOnly: true,
			},
		],
	},
];

// The module of the map with this key ('money'), for a screen that names a module or shows its icon by its key.
export const findModule = (key: ModuleKey): ModuleEntry | undefined => MODULES.find((entry) => entry.key === key);

// The name of a module as the menu writes it ('Geld' for money).
export const getModuleLabel = (key: ModuleKey): string => findModule(key)?.label ?? key;

// Jij, the member's own module. It is not in the list of modules: it opens from the member's name at the foot of
// the menu.
const OWN_MODULE: ModuleEntry = {
	key: 'me',
	label: 'Jij',
	icon: 'user',
	description: 'Je kaart, gegevens en meldingen',
	url: OWN_CARD_URL,
	pages: [
		{
			label: 'Overzicht',
			icon: 'id-card',
			url: OWN_CARD_URL,
		},
		{
			label: 'Declaraties',
			icon: 'file',
			url: OWN_CLAIMS_URL,
			// Declarations are expenses paid for DAC, so they are for the staff: everyone above a plain member.
			shows: (viewer) => viewer.rank !== 'member',
		},
		{
			label: 'Meldingen',
			icon: 'bell',
			url: NOTIFICATION_SETTINGS_URL,
		},
		{
			label: 'Gegevens',
			icon: 'settings',
			url: OWN_DETAILS_URL,
		},
	],
};

// The pages that have a place in the dashboard but no screen yet ("Binnenkort"). Koppelingen is a page of Beheer
// above; Help and the handbook stand on their own.
const HELP_PAGE: DashboardLink = {
	label: 'Help',
	url: '/dashboard/help/',
	icon: 'info',
};

const HANDBOOK_PAGE: DashboardLink = {
	label: 'Handboek',
	url: '/dashboard/handboek/',
	icon: 'book',
};

// Turns a module of the map into a module of the menu, with the viewer's access and only the pages they see. The
// module opens on the first of those pages: "Mail" for whoever has Berichten only for the mail.
const toDashboardModule = (entry: ModuleEntry, viewer: Viewer, hasAllPages: boolean): DashboardModule => {
	const pages = entry.pages
		.filter((page) => hasAllPages || !page.shows || page.shows(viewer))
		.map((page) => ({
			label: page.label,
			icon: page.icon,
			url: page.url,
			isMenuOnly: page.isMenuOnly,
			otherUrls: page.otherUrls,
		}));

	return {
		key: entry.key,
		label: entry.label,
		icon: entry.icon,
		url: pages[0]?.url ?? entry.url,
		access: entry.getAccess ? entry.getAccess(viewer) : viewer.access[entry.key],
		pages,
	};
};

// The dashboard as this viewer sees it. The modules keep their access, also 'none', so the header and the
// no-access check can still find where a path belongs; the menu leaves those out itself.
export const buildViewerMap = (viewer: Viewer): ViewerMap => ({
	modules: MODULES.map((entry) => toDashboardModule(entry, viewer, false)),
	ownModule: toDashboardModule(OWN_MODULE, viewer, false),
	// The handbook is for the moderators, so Help shows for those with access to Leden.
	help: viewer.access.members === 'none' ? [] : [HANDBOOK_PAGE],
	allModules: [...MODULES, OWN_MODULE].map((entry) => toDashboardModule(entry, viewer, true)),
	hasNotificationList: viewer.rank !== 'member' || viewer.hasInternalRole,
});

// The viewer's modules with these keys (as my_access() and the database name them), in menu order. A key the viewer
// has no module for is left out.
export const filterModulesByKeys = (map: ViewerMap, keys: ModuleKey[]): DashboardModule[] => map.modules.filter((module) => keys.includes(module.key));

// Whether the page at `path` is closed to the viewer. A path in a module without access is closed, and so is a page
// that the viewer's map leaves out ("Concepten" without edit access). A path outside the modules ("Help",
// "Handboek") is open.
export const isClosedToViewer = (map: ViewerMap, path: string): boolean => {
	const { module, page } = findPlace(map.allModules, path);

	if (!module) {
		return false;
	}

	if (module.access === 'none') {
		return true;
	}

	if (!page) {
		return false;
	}

	const visibleModule = [...map.modules, map.ownModule].find((item) => item.key === module.key);

	return !visibleModule?.pages.some((item) => item.url === page.url);
};

// The link of the page at `path` that stands outside the modules, Help or the handbook, for its title; none for a page
// of a module. Every viewer gets the title, also one whose menu leaves the handbook out.
export const findHelpLink = (path: string): DashboardLink | undefined => {
	const pagePath = getPagePath(path);

	return [HELP_PAGE, HANDBOOK_PAGE].find((link) => pagePath.startsWith(link.url));
};

// Everything the search can open for this viewer: each page they see, and Help and the handbook when they have them.
export const getSearchablePages = (map: ViewerMap): DashboardLink[] => {
	const modules = [...map.modules, map.ownModule].filter((module) => module.access !== 'none');
	const pages = modules.flatMap((module) => {
		if (module.pages.length === 0) {
			return [{
				label: module.label,
				url: module.url,
				icon: module.icon,
			}];
		}

		return module.pages.map((page) => ({
			label: `${module.label} › ${page.label}`,
			url: page.url,
			icon: module.icon,
		}));
	});

	return [...pages, HELP_PAGE, ...map.help];
};
