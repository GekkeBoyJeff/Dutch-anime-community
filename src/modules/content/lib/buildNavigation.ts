// What: turns a menu bar as it is stored into the props of Navigation for one page: which items and links are current,
// the team's faces and the next event on every card that asks for them. What is not used is left out: an item or link
// without a name or an address (still being filled in), a menu without links (the item becomes a plain link), a card
// without a title, and a card for the next event when nothing is planned.
// Why: the whole menu is data (Home's menu bar, or a page's own), so the site's frame decides nothing itself. Which
// item is current follows from the page: the item the page chose in its settings, and every item and link whose address
// is the page's or one above it. The faces and the next event are not stored: they follow the team and the agenda, so
// they are filled in here.
// Use: const navigation = buildNavigation(stored, { teamFaces, nextEvent }, '/events/dcc/2025', '/agenda');

import type { NavigationFills, SiteNavFeatured, SiteNavMenuLink, SiteNavigation } from '@/modules/content/data/pageFrame';
import type { MenuFeaturedProps, MenuPanelItem, MenuPanelPage, NavigationProps } from '@/types/shapes';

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

// The card as Navigation shows it: without the stored choices, the next event's words when it asks for them (none
// when nothing is planned), and the team's faces when it asks for them.
const buildFeatured = ({ hasTeamFaces, hasNextEvent, ...featured }: SiteNavFeatured, fills: NavigationFills): MenuFeaturedProps | undefined => {
	if (hasNextEvent && !fills.nextEvent) {
		return undefined;
	}

	const card = hasNextEvent && fills.nextEvent
		? {
			...fills.nextEvent,
			imageUrl: featured.imageUrl,
		}
		: featured;

	if (!hasTeamFaces || fills.teamFaces.length === 0) {
		return card;
	}

	return {
		...card,
		faces: fills.teamFaces,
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

export const buildNavigation = (navigation: SiteNavigation, fills: NavigationFills, path: string, activeMenuUrl?: string): NavigationProps => {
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
				// A card is its title with what goes around it, or the next event; the editor empties a card by emptying its
				// fields.
				featured: featured?.title || featured?.hasNextEvent ? buildFeatured(featured, fills) : undefined,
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
