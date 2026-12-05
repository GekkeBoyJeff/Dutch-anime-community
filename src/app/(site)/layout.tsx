import type { Viewport } from 'next';
import type { ReactNode } from 'react';

// The layout of every public page. The route group (site) shares it without changing the address. It draws nothing of
// its own: every page draws the site's frame itself (SiteFrame.tsx), because a page may have its own menu bar and
// footer, and a layout cannot know which page it holds.

// Every page of the site is built once, ahead of time (a static export). The build reads its data with fetches that
// skip Next.js's data cache (getBuildSupabase.ts), so each build shows what is live now instead of what an earlier
// build read; force-static keeps such a fetch from turning a page into one that is rendered on every request.
export const dynamic = 'force-static';

// The site runs to the edges of a phone's screen, under its rounded corners, its home bar and (turned on its side) its
// camera cut-out. The phone then gives the room those take as env(safe-area-inset-…), and the frame, the menu and every
// overlay keep their content out of it. Without this the phone reports no room at all, and the buttons at the foot of
// the menu sit under the rounded corners.
export const viewport: Viewport = {
	viewportFit: 'cover',
};

type SiteLayoutProps = {
	// The page at the current address.
	children: ReactNode;
};

const SiteLayout = ({ children }: SiteLayoutProps) => children;

export default SiteLayout;
