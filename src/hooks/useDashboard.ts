// What: the signed-in member's dashboard, as the layout loaded it: the modules and pages they see, with the counts
// beside the pages, who they are, a way to open the search, and the ways a page tells the layout about itself
// (setMenuPath, setHasActionBar).
// Why: every page header needs the same modules (and counts) as the menu, without loading them again.
// Use: const { modules, ownModule } = useDashboard();

'use client';

import { createContext, useContext } from 'react';

import type { ViewerMap } from '@/lib/dashboardModules';

// The signed-in member as the header of "Jij" shows them.
export type OwnMember = {
	// Their name ("Name Surname").
	name: string;
	// Their Discord name with an @ ("@name").
	handle: string;
	// Their rank ("Yakuza").
	rankLabel: string;
	// Their Discord photo. Without it Amelia shows.
	avatarUrl?: string;
};

// What the layout hands to every page: the signed-in member's map of the dashboard (src/lib/dashboardModules.ts),
// with the counts beside the pages, a way to open the search, and the ways a page tells the layout about itself.
export type DashboardValue = ViewerMap & {
	// The signed-in member, for the header of "Jij", so it never waits for a page's own data.
	own: OwnMember;
	// Opens the search (⌘K), for a button on a page such as "Een lid zoeken" on Start.
	openSearch: () => void;
	// Tells the menu to mark the page at this address instead of the one in the address bar, for a screen whose place
	// depends on its data: changing a live event belongs under the event (Overzicht), not under Concepten. Only for the
	// page that asks; the next page is marked by its own address again.
	setMenuPath: (path: string) => void;
	// Tells the layout whether the page's header shows its bar of actions at the bottom of a phone, so the layout hides
	// the menu's tab bar there and the two never stack. DashboardHeader calls it.
	setHasActionBar: (hasActionBar: boolean) => void;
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
