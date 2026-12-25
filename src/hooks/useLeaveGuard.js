// What: holds back the move to another page of the dashboard while a page has changes that are not saved, so the page
// can ask first ("Je afsluiting is niet opgeslagen"): then it stays, or the move goes on after all. The dashboard's
// layout makes the guard (useCreateLeaveGuard) and hands it through usePageMove to the pages, which turn it on
// (useLeaveGuard), and to every link of the dashboard, which asks it in Next.js's onNavigate before it moves
// (Interactive).
// Why: a page whose changes wait for "Opslaan" loses them when the member taps the way back or the menu; asking keeps
// them from being lost by accident. Next.js calls onNavigate only for a move it makes itself, so a link that opens in
// a new tab (⌘ or Ctrl), downloads a file or leaves the site leaves the page as it is.
// Use: const leaveGuard = useLeaveGuard(draft !== undefined); <Modal open={leaveGuard.isAsking} onClose={leaveGuard.stay}
// … /> and leaveGuard.leave() once saved or dropped.

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { usePageMove } from '@/hooks/usePageMove';

// Whether an address is the page on screen: a move there leaves nothing behind.
const isPageOnScreen = (url) => {
	const to = new URL(url, window.location.href);

	return to.pathname === window.location.pathname && to.search === window.location.search;
};

// Makes the guard, for the dashboard's layout, which hands it to the pages and the links.
// returns.isAsking: Whether a move waits while the page asks.
// returns.setIsGuarded: Turns the guard on while the page has changes that are not saved, and off again.
// returns.holdMove: Holds the move to `url` back while a page guards it, and says whether it did: the page then asks,
//   and the link does not move.
// returns.stay: Stays on the page: the held move is let go.
// returns.leave: Goes on with the held move.
export const useCreateLeaveGuard = () => {
	const router = useRouter();
	// A ref, so turning the guard on and off draws nothing again.
	const isGuarded = useRef(false);
	// A move that was held back while the page asks: where it goes, and whether it keeps the scroll position.
	const [heldMove, setHeldMove] = useState();

	const holdMove = useCallback((url, isScrollKept) => {
		if (!isGuarded.current || isPageOnScreen(url)) {
			return false;
		}

		setHeldMove({
			url,
			isScrollKept,
		});

		return true;
	}, []);

	const setIsGuarded = useCallback((isOn) => {
		isGuarded.current = isOn;
	}, []);

	return useMemo(() => ({
		isAsking: heldMove !== undefined,
		setIsGuarded,
		holdMove,
		stay: () => setHeldMove(undefined),
		// The move goes on from the dialog that asked, so without the page transition, as every link in a dialog.
		leave: () => {
			if (heldMove) {
				router.push(heldMove.url, { scroll: !heldMove.isScrollKept });
			}

			setHeldMove(undefined);
		},
	}), [heldMove, holdMove, router, setIsGuarded]);
};

export const useLeaveGuard = (isGuarded) => {
	const { isAsking, setIsGuarded, stay, leave } = usePageMove().leaveGuard;

	useEffect(() => {
		setIsGuarded(isGuarded);

		return () => setIsGuarded(false);
	}, [isGuarded, setIsGuarded]);

	return {
		isAsking,
		stay,
		leave,
	};
};
