// What a link of the dashboard does around its move, which the dashboard's layout hands to every link (Interactive):
// fetch the data of the page it leads to ahead, ask the leave guard, and open the page with the page transition.

import { createContext, useContext } from 'react';

// Without the dashboard's layout around it, a link fetches nothing ahead, starts no transition and nothing holds it
// back, so it navigates as on the site.
// prefetchPage: Fetches ahead the data of the page at an address (src/modules/dashboard/data/pageQueries.ts).
// startPageTransition: Opens a page with the page transition (usePageTransition.js).
// leaveGuard: The guard a page with changes that are not saved turns on (useLeaveGuard), which a link asks before it
//   moves.
export const PageMoveContext = createContext({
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
