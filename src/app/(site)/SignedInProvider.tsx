'use client';

// Follows whether the visitor is signed in and hands it to every component of the site (useIsSignedIn), so the menu bar
// can show "Dashboard" in place of "Inloggen". A client file of its own beside the site's layout, because that layout
// is a server component and the session lives in the browser.

import { type ReactNode, useEffect, useState } from 'react';

import { SignedInContext } from '@/hooks/useIsSignedIn';

type SignedInProviderProps = {
	// The page of the current address.
	children: ReactNode;
};

const SignedInProvider = ({ children }: SignedInProviderProps) => {
	// Starts as not signed in, as the page was built, so the first render in the browser matches the built page.
	const [isSignedIn, setIsSignedIn] = useState(false);

	useEffect(() => {
		let stopFollowing: (() => void) | undefined;
		let isClosed = false;

		// The session code (with the Supabase client) is loaded after the page has drawn, instead of at the top of the
		// file: this layout is on every page, which would otherwise all load the whole client before they are ready.
		// Following the session reports the one there is at once, and every change after it, such as signing out in
		// another tab.
		import('@/data/me/session').then(({ followSession }) => {
			if (isClosed) {
				return;
			}

			const { data } = followSession((session) => setIsSignedIn(session !== null));
			stopFollowing = () => data.subscription.unsubscribe();
		});

		return () => {
			isClosed = true;
			stopFollowing?.();
		};
	}, []);

	return (
		<SignedInContext.Provider value={isSignedIn}>
			{children}
		</SignedInContext.Provider>
	);
};

export default SignedInProvider;
