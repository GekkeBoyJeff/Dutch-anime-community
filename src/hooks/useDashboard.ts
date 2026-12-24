// What: the signed-in member's dashboard, as the layout loaded it: the modules and pages they see, with the counts
// beside the pages, what they may do per module, who they are, a way to open the search and their own card, and a way
// for a page to tell the menu which page to mark (setMenuPath).
// Why: every page header needs the same modules (and counts) as the menu, without loading them again.
// Use: const { access } = useDashboard(); const canEdit = access.events === 'edit';

import { createContext, useContext } from 'react';

import type { OwnMember } from '@/data/viewer';
import type { ViewerMap } from '@/lib/dashboardModules';

// What the layout hands to every page: the signed-in member's map of the dashboard (src/lib/dashboardModules.ts),
// with the counts beside the pages, a way to open the search and their own card, and a way to tell the menu which page
// to mark.
export type DashboardValue = ViewerMap & {
	// The signed-in member, for the header of "Jij", so it never waits for a page's own data, and for every page that
	// loads their own things or decides what they may do (a dossier's notes).
	own: OwnMember;
	// Opens the search (⌘K), for a button on a page such as "Een lid zoeken" on Start.
	openSearch: () => void;
	// Opens the member's own card on the full screen, the same view as the card button in the menu, for a button on a
	// page such as "Kaart tonen" on "Jij".
	openCard: () => void;
	// Tells the menu to mark the page at this address instead of the one in the address bar, for a screen whose place
	// depends on its data: changing a live event belongs under the event ("Overzicht"), not under "Concepten". Only for
	// the page that asks; the next page is marked by its own address again.
	setMenuPath: (path: string) => void;
};

// Hands the dashboard from the layout to its pages, so every page header gets the same modules (and counts) as the
// menu without loading them again. The layout fills it once, after my_access().
export const DashboardContext = createContext<DashboardValue | undefined>(undefined);

// The dashboard for the member on screen. Pages only render inside the layout once it is loaded, so it is always
// there.
export const useDashboard = (): DashboardValue => {
	const dashboard = useContext(DashboardContext);

	if (!dashboard) {
		throw new Error('useDashboard is only for pages under /dashboard/, inside its layout.');
	}

	return dashboard;
};
