// What: the menu bar and the footer around one address of the site. loadFramePages reads what every page holds for them;
// buildPageFrame chooses: the page's own, or Home's when it has none; for an address without a page of its own (an
// event, a post, sign-in) those of the nearest page above it, with that page's current item.
// Why: Home holds the menu bar and the footer that every page follows, and a page may hold its own (its editor). The
// build (loadPage.ts) and the preview of a page (Preview.tsx) both draw the frame through here, so they cannot differ.
// Use: const frame = buildPageFrame(await loadFramePages(supabase), '/nieuws/kom-langs', teamFaces);

import type { SupabaseClient } from '@supabase/supabase-js';

import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import type { FooterProps } from '@/materials/structures/Footer/Footer';
import type { NavigationProps } from '@/materials/structures/Navigation/Navigation';
import type { Database } from '@/types/database.types';

import { buildNavigation, type SiteNavigation } from './buildNavigation';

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
	const { data, error } = await supabase
		.from('pages')
		.select('path, active_menu_url, live_version:page_versions!pages_live_version_id_fkey (navigation, footer)')
		.eq('is_visible', true)
		.not('live_version_id', 'is', null);

	if (error) {
		throw error;
	}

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

export const buildPageFrame = (pages: FramePage[], path: string, teamFaces: AvatarProps[]): PageFrame => {
	const home = pages.find((page) => page.path === '/');

	// The database keeps both on Home (check_page_version_change), so the site can always draw them.
	if (!home?.navigation || !home.footer) {
		throw new Error('Home has no menu bar and footer to follow.');
	}

	const page = findFramePage(pages, path) ?? home;

	return {
		navigation: buildNavigation(page.navigation ?? home.navigation, teamFaces, path, page.activeMenuUrl),
		footer: page.footer ?? home.footer,
	};
};
