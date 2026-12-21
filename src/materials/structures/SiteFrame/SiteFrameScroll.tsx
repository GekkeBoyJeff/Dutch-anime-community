'use client';

// SiteFrameScroll is the part of the site's frame that scrolls: the menu bar, the page's white panel and the footer. The
// menu bar goes up with the page, and comes back at the top of the screen as soon as the visitor scrolls up, wherever
// they are; back at the top it is part of the page again. The window itself never scrolls, so Next's own scroll reset
// on a new page never reaches this part; it goes back to the top here instead.

// 'use client' makes this a component that also runs in the browser: it follows the address and the scrolling, which
// only the browser knows.

import { usePathname } from 'next/navigation';
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { classNames } from '@/lib/classNames';

type SiteFrameScrollProps = {
	// The menu bar, the page's white panel and the footer under it.
	children: ReactNode;
};

const SiteFrameScroll = ({
	children,
}: SiteFrameScrollProps) => {
	const pathname = usePathname();
	const scrollRef = useRef<HTMLDivElement>(null);
	// Whether the menu bar stands at the top of the screen while the page is scrolled: from the first scroll up until the
	// next scroll down.
	const [isNavigationPinned, setIsNavigationPinned] = useState(false);
	const [shownPathname, setShownPathname] = useState(pathname);

	// A new page starts at the top, with the menu bar part of it again. Setting state during the render, when the address
	// changed, is React's way to follow a new value without an extra effect.
	if (pathname !== shownPathname) {
		setShownPathname(pathname);
		setIsNavigationPinned(false);
	}

	// A layout effect runs before the browser paints, so the scroll lands before the new page shows.
	useLayoutEffect(() => {
		scrollRef.current?.scrollTo({
			top: 0,
			left: 0,
			behavior: 'instant',
		});
	}, [pathname]);

	useEffect(() => {
		const scroller = scrollRef.current;

		if (!scroller) {
			return;
		}

		let lastTop = scroller.scrollTop;

		const handleScroll = () => {
			const top = scroller.scrollTop;
			const navigation = scroller.querySelector(':scope > .navigation');
			// A menu that is open, or a link the keyboard is on, keeps the bar where it is.
			const isNavigationInUse = Boolean(navigation?.contains(document.activeElement) || navigation?.querySelector('[aria-expanded="true"]'));

			if (top <= 0) {
				setIsNavigationPinned(false);
			} else if (top < lastTop) {
				setIsNavigationPinned(true);
			} else if (top > lastTop && !isNavigationInUse) {
				setIsNavigationPinned(false);
			}

			lastTop = top;
		};

		scroller.addEventListener('scroll', handleScroll, { passive: true });

		return () => scroller.removeEventListener('scroll', handleScroll);
	}, []);

	return (
		<div
			ref={scrollRef}
			className={classNames('site-frame-scroll', isNavigationPinned && 'has-pinned-navigation')}
		>
			{children}
		</div>
	);
};

export default SiteFrameScroll;
