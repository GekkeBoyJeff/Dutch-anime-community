// The root layout: the <html> and <body> around every page, with the font, the stylesheets and the query cache every
// page shares.
// Next.js renders it once and puts the page of the current address in `children`.

// Every stylesheet every page shares, in one fixed order: the design system, then every component.
import '@/design-system/globalStyles';

import { SerwistProvider } from '@serwist/next/react';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

import { defaultFont } from '@/design-system/fonts';
import { buildSiteUrl, SITE_NAME } from '@/lib/buildSiteUrl';
import { STARTUP_IMAGES } from '@/lib/startupImages';

import QueryCacheProvider from './QueryCacheProvider';

// The <title> and description of every page. A page can set its own title, which then fills in the %s.
export const metadata: Metadata = {
	// Relative addresses in the metadata (a page's canonical address, its share image) become full ones on this site.
	metadataBase: new URL(buildSiteUrl('/')),
	title: {
		default: SITE_NAME,
		template: `%s · ${SITE_NAME}`,
	},
	description: 'De Nederlandse anime-community.',
	icons: {
		icon: '/icon-amelia.svg',
		// iOS ignores SVG icons for "Add to Home Screen", so it gets a PNG, in the size an iPhone draws.
		apple: '/icon-amelia-180.png',
	},
	// What an iPhone shows the moment the installed app opens, one picture per size of screen.
	appleWebApp: {
		title: 'DAC',
		startupImage: STARTUP_IMAGES,
	},
	// An iPhone uses those pictures only with Apple's own tag; `appleWebApp` writes just the general one, without "apple-".
	other: {
		'apple-mobile-web-app-capable': 'yes',
	},
};

// Every page runs to the edges of a phone's screen, under its rounded corners, its home bar and (turned on its side)
// its camera cut-out. The phone then gives the room those take as env(safe-area-inset-…), and each frame (the site's,
// the dashboard's, a survey's) and every overlay keep their content out of it. Without this the phone reports no room
// at all, and the buttons at the foot of a menu sit under the rounded corners.
export const viewport: Viewport = {
	viewportFit: 'cover',
};

type RootLayoutProps = {
	// The page of the current address, inside its own layouts.
	children: ReactNode;
};

const RootLayout = ({ children }: RootLayoutProps) => {
	return (
		<html
			lang="nl"
			className={defaultFont.variable}
		>
			<body data-colorset="white">
				<SerwistProvider
					swUrl="/sw.js"
					disable={process.env.NODE_ENV !== 'production'}
					// The default reloads the page when the connection returns, which would throw away a half-filled form.
					reloadOnOnline={false}
					// Pages are cached by the worker itself as they load (src/sw.ts), not on every client-side navigation.
					cacheOnNavigation={false}
				>
					<QueryCacheProvider>
						{children}
					</QueryCacheProvider>
				</SerwistProvider>
			</body>
		</html>
	);
};

export default RootLayout;
