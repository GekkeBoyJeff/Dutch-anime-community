'use client';

// SiteFrameScroll is the part of the site's frame that scrolls: the page's white panel and the footer, under the menu
// bar that stays put. The window itself never scrolls, so Next's own scroll reset on a new page never reaches this
// part; it goes back to the top here instead. 'use client' makes this a component that also runs in the browser: it
// follows the address, which only the browser knows while someone clicks through the site.

import { usePathname } from 'next/navigation';
import { type ReactNode, useLayoutEffect, useRef } from 'react';

type SiteFrameScrollProps = {
	// The page's white panel and the footer under it.
	children: ReactNode;
};

const SiteFrameScroll = ({
	children,
}: SiteFrameScrollProps) => {
	const pathname = usePathname();
	const scrollRef = useRef<HTMLDivElement>(null);

	// A layout effect runs before the browser paints, so the scroll lands before the new page shows.
	useLayoutEffect(() => {
		scrollRef.current?.scrollTo({
			top: 0,
			left: 0,
			behavior: 'instant',
		});
	}, [pathname]);

	return (
		<div
			ref={scrollRef}
			className="site-frame-scroll"
		>
			{children}
		</div>
	);
};

export default SiteFrameScroll;
