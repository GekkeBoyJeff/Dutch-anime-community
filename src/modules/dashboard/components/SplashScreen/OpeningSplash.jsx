import { useQuery } from '@tanstack/react-query';
import { useState, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';

import { viewerQuery } from '@/data/viewer';
import { getFirstName } from '@/lib/getFirstName';

import SplashScreen from './SplashScreen';

type OpeningSplashProps = {
	// The dashboard.
	children: ReactNode;
};

// Runs before the splash is drawn: the app was open already when its window loads a page again, as a tapped notification
// does, and then the splash stays away. sessionStorage lasts exactly as long as the app is open.
const SHOW_ONCE = `try {
	if (sessionStorage.getItem('dac-app-opened')) {
		document.head.append(Object.assign(document.createElement('style'), { textContent: '.splash-screen { display: none !important }' }));
	}
	sessionStorage.setItem('dac-app-opened', 'true');
} catch {}`;

const subscribeToNothing = () => () => {};

const isFromLink = () => false;

const isFromServer = () => true;

/**
 * OpeningSplash puts the splash screen over the dashboard when the installed app was just opened, with the first name
 * of whoever is signed in as soon as the copy on the device gives it. What it lies over always stands in the same
 * element, so the page behind it is not made anew when the splash goes.
 */
const OpeningSplash = ({ children }: OpeningSplashProps) => {
	const { data: viewer } = useQuery(viewerQuery());
	// React takes the server's answer only for HTML that came from the server. Whoever comes from the site through a link
	// was in the app already.
	const isLoadedPage = useSyncExternalStore(subscribeToNothing, isFromLink, isFromServer);
	const [hasSplash] = useState(isLoadedPage);

	return (
		<>
			{hasSplash && (
				<>
					<script dangerouslySetInnerHTML={{ __html: SHOW_ONCE }} />
					<SplashScreen
						firstName={viewer ? getFirstName(viewer.own.name) : undefined}
						isSignedOut={viewer === null}
					/>
				</>
			)}
			<div className="splash-screen-behind">{children}</div>
		</>
	);
};

export default OpeningSplash;
