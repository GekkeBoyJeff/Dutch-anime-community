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

// The menu bar stands outside the part that scrolls, so the page goes away under a round edge instead of being cut off
// straight under the menu bar. The <main> is here, so a page returns only its blocks. The strip behind the phone's
// status bar makes an iPhone that runs the site as an installed app (iOS 26 and up) paint that bar in the page colour
// instead of blurring the top; the phone looks for a fixed, opaque element across the full width, so the strip stays a
// real element, without pointer-events: none.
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
