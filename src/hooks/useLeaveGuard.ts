// What: holds back the move to another page of the dashboard while a page has changes that are not saved, so the page
// can ask first ("Je afsluiting is niet opgeslagen"): then it stays, or the move goes on after all. The dashboard's
// layout makes the guard (useCreateLeaveGuard) around the page transition, which every link of the dashboard hands its
// move to (Interactive's onNavigate, through usePageTransition), and gives it to the pages through LeaveGuardContext.
// Why: a page whose changes wait for "Opslaan" loses them when the member taps the way back or the menu; asking keeps
// them from being lost by accident. Next.js calls onNavigate only for a move it makes itself, so a link that opens in
// a new tab (⌘ or Ctrl), downloads a file or leaves the site leaves the page as it is.
// Use: const leaveGuard = useLeaveGuard(draft !== undefined); <Modal open={leaveGuard.isAsking} onClose={leaveGuard.stay}
// … /> and leaveGuard.leave() once saved or dropped.

import { useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import type { StartPageTransition } from '@/hooks/usePageTransition';

// A move that was held back while the page asks: where it goes, and whether it keeps the scroll position.
type HeldMove = {
	url: string;
	isScrollKept: boolean;
};

// What the layout hands the pages.
export type LeaveGuard = {
	// Whether a move waits while the page asks.
	isAsking: boolean;
	// Turns the guard on while the page has changes that are not saved, and off again.
	setIsGuarded: (isGuarded: boolean) => void;
	// Stays on the page: the held move is let go.
	stay: () => void;
	// Goes on with the held move.
	leave: () => void;
};

// Without the dashboard's layout around it, nothing is held back.
export const LeaveGuardContext = createContext<LeaveGuard>({
	isAsking: false,
	setIsGuarded: () => undefined,
	stay: () => undefined,
	leave: () => undefined,
});

// Whether an address is the page on screen: a move there leaves nothing behind.
const isPageOnScreen = (url: string): boolean => {
	const to = new URL(url, window.location.href);

	return to.pathname === window.location.pathname && to.search === window.location.search;
};

// Makes the guard, for the dashboard's layout: `startPageTransition` for the links, which holds a move back while a page
// guards and otherwise starts the page transition, and `guard` for the pages.
export const useCreateLeaveGuard = (startPageTransition: StartPageTransition) => {
	const router = useRouter();
	// A ref, so turning the guard on and off draws nothing again.
	const isGuarded = useRef(false);
	const [heldMove, setHeldMove] = useState<HeldMove>();

	const startGuardedPageTransition = useCallback<StartPageTransition>((url, link, isScrollKept) => {
		if (!isGuarded.current || isPageOnScreen(url)) {
			return startPageTransition(url, link, isScrollKept);
		}

		setHeldMove({
			url,
			isScrollKept,
		});

		return true;
	}, [startPageTransition]);

	const setIsGuarded = useCallback((isOn: boolean) => {
		isGuarded.current = isOn;
	}, []);

	const guard = useMemo<LeaveGuard>(() => ({
		isAsking: heldMove !== undefined,
		setIsGuarded,
		stay: () => setHeldMove(undefined),
		// The move goes on from the dialog that asked, so without the page transition, as every link in a dialog.
		leave: () => {
			if (heldMove) {
				router.push(heldMove.url, { scroll: !heldMove.isScrollKept });
			}

			setHeldMove(undefined);
		},
	}), [heldMove, router, setIsGuarded]);

	return {
		startPageTransition: startGuardedPageTransition,
		guard,
	};
};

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
