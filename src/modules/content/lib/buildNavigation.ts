// What: turns a menu bar as it is stored into the props of Navigation for one page: which items and links are current,
// the team's faces on every card that asks for them. What is not used is left out: an item or link without a name or an
// address (still being filled in), a menu without links (the item becomes a plain link) and a card without a title.
// Why: the whole menu is data (Home's menu bar, or a page's own), so the site's frame decides nothing itself. Which
// item is current follows from the page: the item the page chose in its settings, and every item and link whose address
// is the page's or one above it. The faces are not stored: they follow the team, so they are filled in here.
// Use: const navigation = buildNavigation(stored, teamFaces, '/events/dcc/2025', '/agenda');

import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import type { MenuFeaturedProps } from '@/materials/components/MenuFeatured/MenuFeatured';
import type { MenuPanelItem, MenuPanelPage } from '@/materials/components/MenuPanel/MenuPanel';
import type { NavBrand, NavigationProps, NavLink } from '@/materials/structures/Navigation/Navigation';

// The card beside a menu as stored: what Navigation shows (see MenuFeaturedProps), and whether it gets the team's faces.
type SiteNavFeatured = MenuFeaturedProps & {
	// Shows the first faces of Het team on the card (loadTeamFaces in src/modules/members/data/team.ts). Defaults to no
	// faces.
	hasTeamFaces?: boolean;
};

// A link in an item's menu as stored (see MenuPanelPage). A link that was just added in the editor has no name or address
// yet.
type SiteNavMenuLink = {
	// The page name, e.g. "Regels en veiligheid".
	value?: string;
	// One line under the name. Defaults to none.
	text?: string;
	// Where the link goes.
	url?: string;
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

// A menu bar as stored on a page (Home's, or a page's own): the props of Navigation, with the cards as stored.
export type SiteNavigation = {
	brand: NavBrand;
	items?: SiteNavItem[];
	login?: NavLink;
	dashboard?: NavLink;
	support?: NavLink;
	action?: NavLink;
};

// Whether a link leads to the page at `path` or to a page above it: /events and /events/dcc on /events/dcc/2025. Home
// is above every page, so a link to / counts only on / itself. The #part or ?part of a link does not count, and a link
// to another site never matches.
const isOnOrAbove = (url: string, path: string): boolean => {
	const [address = ''] = url.split(/[?#]/);
	const linkPath = address.replace(/\/+$/, '');
	const pagePath = path.replace(/\/+$/, '');

	if (linkPath === '') {
		return pagePath === '';
	}

	return pagePath === linkPath || pagePath.startsWith(`${linkPath}/`);
};

// The card as Navigation shows it: without the stored choice, and with the team's faces when it asks for them.
const buildFeatured = ({ hasTeamFaces, ...featured }: SiteNavFeatured, teamFaces: AvatarProps[]): MenuFeaturedProps => {
	if (!hasTeamFaces || teamFaces.length === 0) {
		return featured;
	}

	return {
		...featured,
		faces: teamFaces,
	};
};

// The links of an item's menu that have a name and an address, each marked current when the page is at its address or
// under it.
const buildMenuLinks = (links: SiteNavMenuLink[], path: string): MenuPanelPage[] => {
	const built: MenuPanelPage[] = [];

	for (const link of links) {
		if (!link.value || !link.url) {
			continue;
		}

		built.push({
			value: link.value,
			text: link.text ?? '',
			url: link.url,
			isActive: isOnOrAbove(link.url, path),
		});
	}

	return built;
};

export const buildNavigation = (navigation: SiteNavigation, teamFaces: AvatarProps[], path: string, activeMenuUrl?: string): NavigationProps => {
	const items: MenuPanelItem[] = [];

	for (const item of navigation.items ?? []) {
		if (!item.value || !item.url) {
			continue;
		}

		const links = buildMenuLinks(item.menu?.items ?? [], path);
		const featured = item.menu?.featured;
		// Current when the page chose it, when the page is at its address or under it, or when one of its links is.
		const isActive = item.url === activeMenuUrl || isOnOrAbove(item.url, path) || links.some((link) => link.isActive);

		// An item without links in its menu has no menu: it is a plain link to its address.
		if (links.length === 0) {
			items.push({
				value: item.value,
				text: item.text,
				url: item.url,
				isActive,
			});
			continue;
		}

		items.push({
			value: item.value,
			text: item.text,
			url: item.url,
			isActive,
			menu: {
				items: links,
				// A card is its title with what goes around it; the editor empties a card by emptying its fields.
				featured: featured?.title ? buildFeatured(featured, teamFaces) : undefined,
			},
		});
	}

	return {
		brand: navigation.brand,
		items,
		login: navigation.login,
		dashboard: navigation.dashboard,
		support: navigation.support,
		action: navigation.action,
	};
};
