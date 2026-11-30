// The root layout: the <html> and <body> around every page, with the font and the stylesheets every page shares.
// Next.js renders it once and puts the page of the current address in `children`.

// Every stylesheet every page shares, in one fixed order: the design system, then every component.
import '@/design-system/globalStyles';

import { SerwistProvider } from '@serwist/next/react';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { defaultFont } from '@/design-system/fonts';

// The <title> and description of every page. A page can set its own title, which then fills in the %s.
export const metadata: Metadata = {
	title: {
		default: 'Dutch Anime Community',
		template: '%s · Dutch Anime Community',
	},
	description: 'De Nederlandse anime-community.',
	icons: {
		icon: '/icon.svg',
		// iOS ignores SVG icons for "Add to Home Screen", so it gets the PNG.
		apple: '/icon-192.png',
	},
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
				{/* Registers the service worker (src/sw.ts, made by `serwist build` into out/sw.js), which makes the site an
				installable app and shows push notifications. Only on the built site: `npm run dev` has no worker, so
				nothing it caches can get in the way of what you are working on. */}
				<SerwistProvider
					swUrl="/sw.js"
					disable={process.env.NODE_ENV !== 'production'}
					// The default reloads the page when the connection returns, which would throw away a half-filled form.
					reloadOnOnline={false}
					// Pages are cached by the worker itself as they load (src/sw.ts), not on every client-side navigation.
					cacheOnNavigation={false}
				>
					{children}
				</SerwistProvider>
			</body>
		</html>
	);
};

export default RootLayout;
