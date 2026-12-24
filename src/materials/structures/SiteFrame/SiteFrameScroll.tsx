'use client';

// 'use client' makes this a component that also runs in the browser: it follows the address and the scrolling, which
// only the browser knows.

import { usePathname } from 'next/navigation';
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { classNames } from '@/lib/classNames';

type SiteFrameScrollProps = {
	// The menu bar, the page's white panel and the footer under it.
	children: ReactNode;
};

/**
 * SiteFrameScroll is the part of the site's frame that scrolls: the menu bar, the page's white panel and the footer.
 * The menu bar stays at the top of the screen; it slides away once the visitor has scrolled down further than the bar
 * is tall, and slides back in as soon as they scroll up, wherever they are. A menu that is open or a link the keyboard
 * is on keeps it there. The window itself never scrolls, so Next's own scroll reset on a new page never reaches this
 * part; it goes back to the top here.
 */
const SiteFrameScroll = ({
	children,
}: SiteFrameScrollProps) => {
	const pathname = usePathname();
	const scrollRef = useRef<HTMLDivElement>(null);
	const [isNavigationHidden, setIsNavigationHidden] = useState(false);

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
		const navigation = scroller?.querySelector<HTMLElement>(':scope > .navigation');

		if (!scroller || !navigation) {
			return;
		}

		let lastTop = scroller.scrollTop;
		// Where the visitor last scrolled up, or the top of the page: going down from there, the bar stays until the page
		// has gone further than the bar is tall, so a small move while reading leaves it where it is.
		let downFrom = lastTop;

		const handleScroll = () => {
			// Safari lets the page bounce past its top and its bottom; the bounce back is not the visitor scrolling up.
			const top = Math.min(Math.max(scroller.scrollTop, 0), scroller.scrollHeight - scroller.clientHeight);
			// A menu that is open, or a link the keyboard is on, keeps the bar where it is.
			const isNavigationInUse = navigation.contains(document.activeElement) || navigation.querySelector('[aria-expanded="true"]') !== null;

			if (top < lastTop || top === 0) {
				downFrom = top;
				setIsNavigationHidden(false);
			} else if (top > lastTop && top - downFrom > navigation.offsetHeight && !isNavigationInUse) {
				setIsNavigationHidden(true);
			}

			lastTop = top;
		};

		// Tabbing into the bar brings it in, so the keyboard never lands on a link that is out of sight.
		const handleFocusIn = () => setIsNavigationHidden(false);

		scroller.addEventListener('scroll', handleScroll, { passive: true });
		navigation.addEventListener('focusin', handleFocusIn);

		return () => {
			scroller.removeEventListener('scroll', handleScroll);
			navigation.removeEventListener('focusin', handleFocusIn);
		};
	}, []);

	return (
		<div
			ref={scrollRef}
			className={classNames('site-frame-scroll', isNavigationHidden && 'has-hidden-navigation')}
		>
			{children}
		</div>
	);
};

export default SiteFrameScroll;
