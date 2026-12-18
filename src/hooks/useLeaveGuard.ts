// What: holds back the move to another page of the dashboard while a page has changes that are not saved, so the page
// can ask first ("Je afsluiting is niet opgeslagen"): then it stays, or the move goes on after all. The dashboard's
// layout makes the guard (useCreateLeaveGuard) and hands it through LeaveGuardContext to the pages, which turn it on
// (useLeaveGuard), and to every link of the dashboard, which asks it in Next.js's onNavigate before it moves
// (Interactive, through useHoldMove).
// Why: a page whose changes wait for "Opslaan" loses them when the member taps the way back or the menu; asking keeps
// them from being lost by accident. Next.js calls onNavigate only for a move it makes itself, so a link that opens in
// a new tab (⌘ or Ctrl), downloads a file or leaves the site leaves the page as it is.
// Use: const leaveGuard = useLeaveGuard(draft !== undefined); <Modal open={leaveGuard.isAsking} onClose={leaveGuard.stay}
// … /> and leaveGuard.leave() once saved or dropped.

import { useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

// A move that was held back while the page asks: where it goes, and whether it keeps the scroll position.
type HeldMove = {
	url: string;
	isScrollKept: boolean;
};

// What the layout hands the pages and the links.
export type LeaveGuard = {
	// Whether a move waits while the page asks.
	isAsking: boolean;
	// Turns the guard on while the page has changes that are not saved, and off again.
	setIsGuarded: (isGuarded: boolean) => void;
	// Holds the move to `url` back while a page guards it, and says whether it did: the page then asks, and the link
	// does not move.
	holdMove: (url: string, isScrollKept: boolean) => boolean;
	// Stays on the page: the held move is let go.
	stay: () => void;
	// Goes on with the held move.
	leave: () => void;
};

// Without the dashboard's layout around it, nothing is held back.
export const LeaveGuardContext = createContext<LeaveGuard>({
	isAsking: false,
	setIsGuarded: () => undefined,
	holdMove: () => false,
	stay: () => undefined,
	leave: () => undefined,
});

// Whether an address is the page on screen: a move there leaves nothing behind.
const isPageOnScreen = (url: string): boolean => {
	const to = new URL(url, window.location.href);

	return to.pathname === window.location.pathname && to.search === window.location.search;
};

// Makes the guard, for the dashboard's layout.
export const useCreateLeaveGuard = () => {
	const router = useRouter();
	// A ref, so turning the guard on and off draws nothing again.
	const isGuarded = useRef(false);
	const [heldMove, setHeldMove] = useState<HeldMove>();

	const holdMove = useCallback((url: string, isScrollKept: boolean) => {
		if (!isGuarded.current || isPageOnScreen(url)) {
			return false;
		}

		setHeldMove({
			url,
			isScrollKept,
		});

		return true;
	}, []);

	const setIsGuarded = useCallback((isOn: boolean) => {
		isGuarded.current = isOn;
	}, []);

	return useMemo<LeaveGuard>(() => ({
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

// For a link: the guard's holdMove, which it calls before it moves.
export const useHoldMove = () => useContext(LeaveGuardContext).holdMove;

export const useLeaveGuard = (isGuarded: boolean) => {
	const { isAsking, setIsGuarded, stay, leave } = useContext(LeaveGuardContext);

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
