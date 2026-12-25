import type { ReactNode } from 'react';

import SignedInProvider from './SignedInProvider';

// The layout of every public page. The route group (site) shares it without changing the address. It draws nothing of
// its own: every page draws the site's frame itself (SiteFrame.tsx), because a page may have its own menu bar and
// footer, and a layout cannot know which page it holds. It only follows whether the visitor is signed in
// (SignedInProvider), for the menu bar of every page.

// Every page of the site is built once, ahead of time (a static export). The build reads its data with fetches that
// skip Next.js's data cache (getBuildSupabase in src/data/supabase.ts), so each build shows what is live now instead
// of what an earlier build read; force-static keeps such a fetch from turning a page into one that is rendered on every
// request.
export const dynamic = 'force-static';

type SiteLayoutProps = {
	// The page at the current address.
	children: ReactNode;
};

const SiteLayout = ({ children }: SiteLayoutProps) => (
	<SignedInProvider>
		{children}
	</SignedInProvider>
);

export default SiteLayout;
