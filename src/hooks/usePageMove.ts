// What a link of the dashboard does around its move, which the dashboard's layout hands to every link (Interactive):
// fetch the data of the page it leads to ahead, ask the leave guard, and open the page with the page transition.

import { createContext, useContext } from 'react';

import type { LeaveGuard } from '@/hooks/useLeaveGuard';
import type { StartPageTransition } from '@/hooks/usePageTransition';

export type PageMove = {
	// Fetches ahead the data of the page at an address (src/modules/dashboard/data/pageQueries.ts).
	prefetchPage: (url: string) => void;
	// Opens a page with the page transition (usePageTransition.ts).
	startPageTransition: StartPageTransition;
	// The guard a page with changes that are not saved turns on (useLeaveGuard), which a link asks before it moves.
	leaveGuard: LeaveGuard;
};

// Without the dashboard's layout around it, a link fetches nothing ahead, starts no transition and nothing holds it
// back, so it navigates as on the site.
export const PageMoveContext = createContext<PageMove>({
	prefetchPage: () => undefined,
	startPageTransition: () => false,
	leaveGuard: {
		isAsking: false,
		setIsGuarded: () => undefined,
		holdMove: () => false,
		stay: () => undefined,
		leave: () => undefined,
	},
});

export const usePageMove = () => useContext(PageMoveContext);
