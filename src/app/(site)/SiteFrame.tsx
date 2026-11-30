import type { ReactNode } from 'react';

import type { FooterProps } from '@/materials/structures/Footer/Footer';
import Footer from '@/materials/structures/Footer/Footer';
import type { NavigationProps } from '@/materials/structures/Navigation/Navigation';
import Navigation from '@/materials/structures/Navigation/Navigation';

import PageFrameScroll from './PageFrameScroll';

// The frame around every public page: the menu bar on top, the page in a white panel, and the footer below it. Every
// page draws it around its blocks, with its own menu bar and footer or Home's (loadPageFrame in loadPage.ts); what they
// show is edited in the page editor. The frame only draws it.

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
// without a <main> of its own.
const SiteFrame = ({
	navigation,
	footer,
	children,
}: SiteFrameProps) => {
	return (
		<div className="page-frame">
			{navigation && <Navigation {...navigation} />}
			<PageFrameScroll>
				<div
					className="page-panel"
					data-colorset="white"
				>
					<main>{children}</main>
				</div>
				{footer && <Footer {...footer} />}
			</PageFrameScroll>
		</div>
	);
};

export default SiteFrame;
