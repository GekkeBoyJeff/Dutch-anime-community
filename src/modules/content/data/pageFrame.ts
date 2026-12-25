// What: the menu bar and the footer around one address of the site. loadFramePages reads what every page holds for them;
// buildPageFrame chooses: the page's own, or Home's when it has none; for an address without a page of its own (an
// event, a post, sign-in) those of the nearest page above it, with that page's current item.
// Why: Home holds the menu bar and the footer that every page follows, and a page may hold its own (its editor). The
// build (livePage.ts) and the preview of a page (Preview.jsx) both draw the frame through here, so they cannot differ.
// Use: const frame = buildPageFrame(await loadFramePages(supabase), '/nieuws/kom-langs', { teamFaces, nextEvent });

import type { SupabaseClient } from '@supabase/supabase-js';

import { buildNavigation } from '@/modules/content/lib/buildNavigation';
import type { Database } from '@/types/database.types';
import type { AvatarProps, FooterProps, MenuFeaturedProps, NavigationProps } from '@/types/shapes';

type NavBrand = NavigationProps['brand'];
type NavLink = NonNullable<NavigationProps['login']>;

// What the menu shows that is not stored, read once while a page is built: the team's faces, and the card of the
// next event (none when nothing is planned).
export type NavigationFills = {
	teamFaces: AvatarProps[];
	nextEvent?: MenuFeaturedProps;
};

// The card beside a menu as stored: what Navigation shows (see MenuFeatured), and whether it gets the team's faces.
export type SiteNavFeatured = MenuFeaturedProps & {
	// Shows the first faces of Het team on the card (loadTeamFaces in src/modules/members/data/team.ts). Defaults to no
	// faces.
	hasTeamFaces?: boolean;
	// Shows the next event on the card instead of the stored words, or else the next evening that comes back every week
	// (findNextEventCard in src/modules/events/lib); with neither the menu shows no card. The stored picture stays.
	// Defaults to the stored card.
	hasNextEvent?: boolean;
};

// A menu bar as stored on a page (Home's, or a page's own): the props of Navigation, with the cards as stored.
export type SiteNavigation = {
	brand: NavBrand;
	items?: SiteNavItem[];
	login?: NavLink;
	dashboard?: NavLink;
	support?: NavLink;
	action?: NavLink;
};

// An item of the menu bar as stored (see MenuPanelItem). An item that was just added has no name or address yet.
type SiteNavItem = {
	// The name in the bar, e.g. "Agenda".
	value?: string;
	// One line under the name in the phone and tablet menu. Defaults to none.
	text?: string;
	// Where the item goes.
	url?: string;
	// The links under the item and the card beside them. Defaults to none.
	menu?: {
		items?: SiteNavMenuLink[];
		featured?: SiteNavFeatured;
	};
};

// A link in an item's menu as stored (see MenuPanelPage). A link that was just added in the editor has no name or address
// yet.
export type SiteNavMenuLink = {
	// The page name, e.g. "Regels en veiligheid".
	value?: string;
	// One line under the name. Defaults to none.
	text?: string;
	// Where the link goes.
	url?: string;
};

// What a page holds for the frame.
export type FramePage = {
	// The page's address, '/' for Home.
	path: string;
	// The page's own menu bar, as stored. Defaults to none: it follows Home.
	navigation?: SiteNavigation;
	// The page's own footer. Defaults to none: it follows Home.
	footer?: FooterProps;
	// The address of the menu item the page chose as current. Defaults to none: only the address decides.
	activeMenuUrl?: string;
};

// The menu bar and the footer of one address, ready for SiteFrame.
export type PageFrame = {
	navigation: NavigationProps;
	footer: FooterProps;
};

// What every page that is on the site holds for the frame, as it is live. The site (signed out) reads only live pages
// (RLS); a page that is off the site gives no frame to the pages under it.
export const loadFramePages = async (supabase: SupabaseClient<Database>): Promise<FramePage[]> => {
	const { data } = await supabase
		.from('pages')
		.select('path, active_menu_url, live_version:page_versions!pages_live_version_id_fkey (navigation, footer)')
		.eq('is_visible', true)
		.not('live_version_id', 'is', null)
		.throwOnError();

	return data.map((page) => ({
		path: page.path,
		// The stored menu bar and footer are the props of Navigation and Footer (JSON); null means the page follows Home.
		navigation: (page.live_version?.navigation ?? undefined) as SiteNavigation | undefined,
		footer: (page.live_version?.footer ?? undefined) as FooterProps | undefined,
		activeMenuUrl: page.active_menu_url ?? undefined,
	}));
};

// The page whose frame an address shows: the page at that address, or else the nearest page above it (/nieuws for
// /nieuws/kom-langs), up to Home.
const findFramePage = (pages: FramePage[], path: string): FramePage | undefined => {
	const parts = path.split('/').filter(Boolean);

	for (let count = parts.length; count >= 0; count -= 1) {
		const candidate = `/${parts.slice(0, count).join('/')}`;
		const page = pages.find((other) => other.path === candidate);

		if (page) {
			return page;
		}
	}

	return undefined;
};

export const buildPageFrame = (pages: FramePage[], path: string, fills: NavigationFills): PageFrame => {
	const home = pages.find((page) => page.path === '/');

	// The database keeps both on Home (check_page_version_change), so the site can always draw them.
	if (!home?.navigation || !home.footer) {
		throw new Error('Home has no menu bar and footer to follow.');
	}

	const page = findFramePage(pages, path) ?? home;

	return {
		navigation: buildNavigation(page.navigation ?? home.navigation, fills, path, page.activeMenuUrl),
		footer: page.footer ?? home.footer,
	};
};
