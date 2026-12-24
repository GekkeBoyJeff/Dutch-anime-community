import type { ReactNode } from 'react';

import StatusBarFill from '@/materials/basics/StatusBarFill/StatusBarFill';
import type { FooterProps } from '@/materials/structures/Footer/Footer';
import Footer from '@/materials/structures/Footer/Footer';
import type { NavigationProps } from '@/materials/structures/Navigation/Navigation';
import Navigation from '@/materials/structures/Navigation/Navigation';

import SiteFrameScroll from './SiteFrameScroll';

export type SiteFrameProps = {
	// The menu bar, as loadPageFrame() gives it. Defaults to none: the page stands without it (one block on its own in
	// "Blok toevoegen").
	navigation?: NavigationProps;
	// What the footer says. Defaults to none, like the menu bar.
	footer?: FooterProps;
	// The page in the white panel: its blocks, each a section.
	children: ReactNode;
};

/**
 * SiteFrame is the frame around every public page: the menu bar on top, the page in a white panel, and the footer below
 * it. The frame only draws them; what the menu bar and the footer show comes in as props.
 *
 * The menu bar stands at the top of the part that scrolls: it goes up with the page, and SiteFrameScroll brings it back
 * as soon as the visitor scrolls up. The `<main>` is here, so a page returns only its blocks.
 */
const SiteFrame = ({
	navigation,
	footer,
	children,
}: SiteFrameProps) => {
	return (
		<div className="site-frame">
			<StatusBarFill />
			<SiteFrameScroll>
				{navigation && <Navigation {...navigation} />}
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
