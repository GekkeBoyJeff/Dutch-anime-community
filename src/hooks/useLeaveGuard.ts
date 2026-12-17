// What: holds back a link to another page of the site while a page has changes that are not saved, so the page can ask
// first ("Je afsluiting is niet opgeslagen"): then it stays, or the link goes on after all.
// Why: a page whose changes wait for "Opslaan" loses them when the member taps the way back or the menu; asking keeps
// them from being lost by accident. A link that opens in a new tab, or leaves the site, leaves the page as it is.
// Use: const leaveGuard = useLeaveGuard(draft !== undefined); <Modal open={leaveGuard.isAsking} onClose={leaveGuard.stay}
// … /> and leaveGuard.leave() once saved or dropped.

import { useEffect, useRef, useState } from 'react';

// A click that opens a link in a new tab or window, or saves it: it leaves the page where it is.
const isOpeningElsewhere = (event: MouseEvent): boolean => event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

// The link a click went to when it leads to another page of this site in the same tab; none otherwise.
const findLeavingLink = (event: MouseEvent): HTMLAnchorElement | undefined => {
	const link = event.target instanceof Element ? event.target.closest('a[href]') : null;

	if (!(link instanceof HTMLAnchorElement) || link.target === '_blank' || link.hasAttribute('download')) {
		return undefined;
	}

	const isOtherPage = link.pathname !== window.location.pathname || link.search !== window.location.search;

	return link.origin === window.location.origin && isOtherPage ? link : undefined;
};

export const useLeaveGuard = (isGuarded: boolean) => {
	// The link that was held back while the page asks; none while it does not.
	const [leavingLink, setLeavingLink] = useState<HTMLAnchorElement>();
	// Set while the held link is clicked again on the way out, so that click goes through.
	const isLeaving = useRef(false);

	// The click is caught on the document before it reaches the link (the capture phase), so neither Next.js nor the
	// page transition starts the move.
	useEffect(() => {
		if (!isGuarded) {
			return;
		}

		const handleClick = (event: MouseEvent) => {
			if (isLeaving.current || event.defaultPrevented || isOpeningElsewhere(event)) {
				return;
			}

			const link = findLeavingLink(event);

			if (!link) {
				return;
			}

			event.preventDefault();
			event.stopPropagation();
			setLeavingLink(link);
		};

		document.addEventListener('click', handleClick, true);

		return () => document.removeEventListener('click', handleClick, true);
	}, [isGuarded]);

	// Goes on to the page the held link leads to, as the link itself would.
	const leave = () => {
		isLeaving.current = true;
		leavingLink?.click();
		isLeaving.current = false;
		setLeavingLink(undefined);
	};

	return {
		// Whether the page asks now, after a link was held back.
		isAsking: leavingLink !== undefined,
		// Stays on the page: the held link is let go.
		stay: () => setLeavingLink(undefined),
		leave,
	};
};
