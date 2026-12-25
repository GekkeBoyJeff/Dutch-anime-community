// What: for anything that covers the page, such as a dialog, drawer or full-screen menu: while `isOpen` is true the
// page behind it cannot scroll, and Escape calls `onClose`. Everything is put back when it closes.
// Why: everything that covers the page (the menu below the desktop width, the dashboard search, a search field and a new
// mail on a phone, a page's preview, a survey's walkthrough) must lock the same scroller and keep the page from shifting
// sideways the same way.
// Use: useOverlay(isMenuOpen, handleCloseMenu);

import { useEffect, useEffectEvent } from 'react';

export const useOverlay = (isOpen: boolean, onClose: () => void) => {
	// Escape calls the latest onClose without being a reason to run the effect again: a caller passes a new function on
	// every render, which would otherwise unlock and lock the page again each time.
	const handleEscape = useEffectEvent(onClose);

	useEffect(() => {
		if (!isOpen) {
			return undefined;
		}

		// On the site the page scrolls inside .site-frame-scroll, not the body. Elsewhere (the dashboard on a desktop, a
		// story without the frame) the body scrolls, so both are locked. On a phone and a tablet the dashboard scrolls its
		// panel, which the menu and the search cover.
		const frame = document.querySelector<HTMLElement>('.site-frame-scroll');
		const previous = {
			overflow: document.body.style.overflow,
			paddingRight: document.body.style.paddingRight,
			frameOverflow: frame?.style.overflowY ?? '',
			framePadding: frame?.style.paddingRight ?? '',
		};

		// Hiding the scrollbar makes the page wider. Padding of the same width keeps the content from
		// shifting sideways.
		const scrollbarWidth = frame
			? frame.offsetWidth - frame.clientWidth
			: window.innerWidth - document.documentElement.clientWidth;

		document.body.style.overflow = 'hidden';

		if (frame) {
			frame.style.overflowY = 'hidden';
		}

		if (scrollbarWidth > 0) {
			(frame ?? document.body).style.paddingRight = `${scrollbarWidth}px`;
		}

		const closeOnEscape = (event: KeyboardEvent) => {
			if (event.key === 'Escape') {
				handleEscape();
			}
		};

		document.addEventListener('keydown', closeOnEscape);

		return () => {
			document.body.style.overflow = previous.overflow;
			document.body.style.paddingRight = previous.paddingRight;

			if (frame) {
				frame.style.overflowY = previous.frameOverflow;
				frame.style.paddingRight = previous.framePadding;
			}

			document.removeEventListener('keydown', closeOnEscape);
		};
	}, [isOpen]);
};
