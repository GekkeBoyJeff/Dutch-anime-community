// What: the map of the dashboard: every module and its pages, with their names, addresses and order, and where an
// address is in that map (findPlace).
// Why: the menu, the page header and the search all read this one list, so they always agree on what exists and where
// it is. A module is one area of work (Geld, Leden …); its pages are the entries under it in the menu. Which of them
// someone sees comes from their access per module, which the database gives through my_access(). Hiding a module here
// protects nothing: the database refuses the data to anyone without access.
// Use: const map = buildViewerMap(viewer); const { module, page } = findPlace(map.allModules, pathname);

import { AUDIT_LOG_URL, INTERNAL_ROLES_URL, LINKS_URL, ROLES_URL } from '@/lib/urls/buildAccessUrls';
import { APPS_URL } from '@/lib/urls/buildAppsUrls';
import { CONS_URL } from '@/lib/urls/buildConsUrls';
import { MEDIA_URL, POSTS_URL, SITE_PAGES_URL } from '@/lib/urls/buildContentUrls';
import { DRAFT_EVENTS_URL, EVENTS_URL, NEW_EDITION_URL, OWN_SIGNUPS_URL, PLAN_EVENT_URL, SCANNER_URL } from '@/lib/urls/buildEventUrls';
import { BANS_URL, MEMBER_LOG_URL, MEMBERS_URL } from '@/lib/urls/buildMemberUrls';
import { CLOSING_URL, FORMS_URL, MAIL_URL, MAILBOXES_URL } from '@/lib/urls/buildMessageUrls';
import { CLAIMS_URL, COSTS_URL, INCOMES_URL, YEAR_OVERVIEW_URL } from '@/lib/urls/buildMoneyUrls';
import { SEND_ANNOUNCEMENT_URL } from '@/lib/urls/buildNotificationUrls';
import { FINISH_CARD_URL, NOTIFICATION_SETTINGS_URL, OWN_CARD_URL, OWN_CLAIMS_URL, OWN_DETAILS_URL } from '@/lib/urls/buildOwnUrls';
import { PICTIONARY_URL } from '@/lib/urls/buildPictionaryUrls';
import { SURVEYS_URL } from '@/lib/urls/buildSurveyUrls';

// Where the dashboard starts, and its Start page: the start of every address in it. The database leads a notification
// here when it has no page of its own (private.notify_internal_role_given(), private.send_shift_reminders()).
export const DASHBOARD_URL = '/dashboard/';

// The part of a path that names the page: everything before its query or anchor.
export const getPagePath = (url) => url.split(/[?#]/)[0] ?? url;

// Finds where `currentPath` is: the page (or module without pages) whose url is the longest start of the path. A detail
// ("/dashboard/leden/lid/?id=7") starts with its list's url ("/dashboard/leden/"), so that list is the page that stays
// marked. A page's otherUrls count as its own, for a screen whose address lies elsewhere. The menu and the page header
// both call this, so they can never disagree about where you are. It gives its module, the page that stays marked, and
// whether the path is a detail under that page (one event, one member) rather than the page itself.
export const findPlace = (modules, currentPath) => {
	const path = getPagePath(currentPath);
	let place = { isDetail: false };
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
export const isFullScreenPage = (path) => {
	const pagePath = getPagePath(path);

	return [...MODULES, OWN_MODULE].some((entry) => entry.fullScreenUrls?.some((url) => pagePath.startsWith(url)));
};

// The modules in menu order. Start, Cons and Apps have no pages. A module opens on its first page, so that page has the
// module's url. Details (one event, one member) come later as ?id= on a page's url, because the site is a static
// export. The roles of "Beheer › Rollen" read it too: what each role may do, and a role's row per module.
// description: What the module holds, under its name on a role's page in Beheer ("Kosten, inkomsten, declaraties,
//   jaaroverzicht"); Berichten has none, because Beheer does not set who opens it.
// buttonIconPosition: The side of the icon on the buttons of its pages.
// pages: Its pages. `shows` leaves a page out for some people, on top of the access to its module. `isMenuOnly` keeps
//   it in the menu but out of the tabs under the title on a tablet and a phone. `otherUrls` are addresses elsewhere
//   whose screens belong under this page: the menu marks it there, and the breadcrumb names it.
// fullScreenUrls: Addresses in the module that open full screen, without the menu and the header, each with every
//   address under it: a tool for the stand or the podium, or finishing your card. Defaults to none.
export const MODULES = [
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
		buttonIconPosition: 'end',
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
				otherUrls: [PLAN_EVENT_URL, NEW_EDITION_URL],
			},
		],
		fullScreenUrls: [SCANNER_URL],
	},
	{
		key: 'cons',
		label: 'Cons',
		description: 'Conventies, contacten, informatie, edities',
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
		fullScreenUrls: [PICTIONARY_URL],
	},
	{
		key: 'members',
		label: 'Leden',
		icon: 'users',
		description: 'Leden, warns, notities',
		url: MEMBERS_URL,
		buttonIconPosition: 'end',
		pages: [
			{
				label: 'Iedereen',
				icon: 'users',
				url: MEMBERS_URL,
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
		buttonIconPosition: 'end',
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
		buttonIconPosition: 'end',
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
		url: FORMS_URL,
		// Berichten opens for whoever the database lets in (private.may_open_messages()): the Oyabun, whoever may hold a
		// mailbox (yakuza and higher), also before a web developer gives them one, and the web developers, who use every
		// mailbox. The database shows each of them only the mail of the mailboxes they may use.
		pages: [
			{
				label: 'Formulieren',
				icon: 'chat',
				url: FORMS_URL,
				// The site's forms are the Oyabun's alone, as private.can_use_forms() decides in the database; the rest of
				// Berichten opens for more people.
				shows: (viewer) => viewer.isOyabun,
			},
			{
				label: 'Mail',
				icon: 'mail',
				url: MAIL_URL,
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
				// Below the desktop width Formulieren and Mail are the tabs; Formulieren opens it with a button there, and the
				// menu holds it.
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
		buttonIconPosition: 'end',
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
export const findModule = (key) => MODULES.find((entry) => entry.key === key);

// The name of a module as the menu writes it ('Geld' for money).
export const getModuleLabel = (key) => findModule(key)?.label ?? key;

// Jij, the member's own module. It is not in the list of modules: it opens from the member's name at the foot of
// the menu.
const OWN_MODULE = {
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
	fullScreenUrls: [FINISH_CARD_URL],
};

// The pages that have a place in the dashboard but no screen yet ("Binnenkort"). Koppelingen is a page of Beheer
// above; Help and the handbook stand on their own.
const HELP_PAGE = {
	label: 'Help',
	url: '/dashboard/help/',
	icon: 'info',
};

const HANDBOOK_PAGE = {
	label: 'Handboek',
	url: '/dashboard/handboek/',
	icon: 'book',
};

// Turns a module of the map into a module of the menu, with the viewer's access and only the pages they see; with
// hasAllPages every page stays (allModules). The module opens on the first of those pages: "Mail" for whoever has
// Berichten only for the mail.
const toDashboardModule = (entry, viewer, hasAllPages) => {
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
		access: viewer.access[entry.key],
		pages,
		buttonIconPosition: entry.buttonIconPosition,
	};
};

// The dashboard as this viewer sees it. The modules keep their access, also 'none', so the header and the
// no-access check can still find where a path belongs; the menu leaves those out itself.
// viewer: Who looks at the dashboard: what they may do per module, their rank (a few pages depend on the rank),
//   whether they hold at least one internal role (editor, treasurer, web developer), which gives access on top of the
//   rank, whether they are the Oyabun (OwnMember.isOyabun) and whether they are a web developer.
export const buildViewerMap = (viewer) => ({
	modules: MODULES.map((entry) => toDashboardModule(entry, viewer, false)),
	ownModule: toDashboardModule(OWN_MODULE, viewer, false),
	// The handbook is for the moderators, so Help shows for those with access to Leden.
	help: viewer.access.members === 'none' ? [] : [HANDBOOK_PAGE],
	allModules: [...MODULES, OWN_MODULE].map((entry) => toDashboardModule(entry, viewer, true)),
	access: viewer.access,
	hasNotificationList: viewer.rank !== 'member' || viewer.hasInternalRole,
	// "Melding versturen" is the Oyabun's alone, as private.can_send_announcements() decides in the database; the rest of
	// Apps opens for more people.
	closedUrls: viewer.isOyabun ? [] : [SEND_ANNOUNCEMENT_URL],
});

// The viewer's modules with these keys (as my_access() and the database name them), in menu order. A key the viewer
// has no module for is left out.
export const filterModulesByKeys = (map, keys) => map.modules.filter((module) => keys.includes(module.key));

// Whether the page at `path` is closed to the viewer. A path in a module without access is closed, and so is a page
// that the viewer's map leaves out ("Concepten" without edit access) or one of its closedUrls ("Melding versturen" in
// Apps). A path outside the modules ("Help", "Handboek") is open.
export const isClosedToViewer = (map, path) => {
	const { module, page } = findPlace(map.allModules, path);

	if (!module) {
		return false;
	}

	if (module.access === 'none' || map.closedUrls.some((url) => getPagePath(path).startsWith(url))) {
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
export const findHelpLink = (path) => {
	const pagePath = getPagePath(path);

	return [HELP_PAGE, HANDBOOK_PAGE].find((link) => pagePath.startsWith(link.url));
};

// Everything the search can open for this viewer: each page they see, and Help and the handbook when they have them.
export const getSearchablePages = (map) => {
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
