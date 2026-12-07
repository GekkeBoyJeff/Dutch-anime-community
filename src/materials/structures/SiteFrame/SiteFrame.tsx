import type { ReactNode } from 'react';

import type { FooterProps } from '@/materials/structures/Footer/Footer';
import Footer from '@/materials/structures/Footer/Footer';
import type { NavigationProps } from '@/materials/structures/Navigation/Navigation';
import Navigation from '@/materials/structures/Navigation/Navigation';

import SiteFrameScroll from './SiteFrameScroll';

// The frame around every public page: the menu bar on top, the page in a white panel, and the footer below it. The frame
// only draws them; what the menu bar and the footer show comes in as props.

export type SiteFrameProps = {
	// The menu bar, as loadPageFrame() gives it. Defaults to none: the page stands without it (one block on its own in
	// "Blok toevoegen").
	navigation?: NavigationProps;
	// What the footer says. Defaults to none, like the menu bar.
	footer?: FooterProps;
	// The page in the white panel: its blocks, each a section.
	children: ReactNode;
};

// The menu bar stands above the part that scrolls, instead of sticking inside it: the white panel and the footer
// scroll under it, in a window with round top corners, so what scrolls up disappears behind a round edge rather than
// being cut off straight under the menu bar. The <main> is here, so a page returns only its blocks (each a Section),
// without a <main> of its own. A fixed strip in the page colour stands behind the phone's status bar: an iPhone that
// runs the site as an installed app (iOS 26 and up) then paints its status bar in that colour, where it would otherwise
// blur the top. The phone looks for a fixed, opaque element across the full width there, so it stays a real element,
// without pointer-events: none. Without a status bar (a browser, a preview) it has no height.
const SiteFrame = ({
	navigation,
	footer,
	children,
}: SiteFrameProps) => {
	return (
		<div className="site-frame">
			<div className="site-frame-status-bar" />
			{navigation && <Navigation {...navigation} />}
			<SiteFrameScroll>
				<div
					className="site-frame-panel"
					data-colorset="white"
				>
					<main className="site-frame-main">{children}</main>
				</div>
				{footer && <Footer {...footer} />}
			</SiteFrameScroll>
		</div>
	);
};

export default SiteFrame;
