// What: whether the visitor of the site is signed in, as the site's layout follows it (SignedInProvider beside it).
// Why: every page of the site is built ahead of time for a visitor who is not signed in, so only the browser knows; the
// menu bar shows "Dashboard" in place of "Inloggen" for whoever is.
// Use: const isSignedIn = useIsSignedIn();

import { createContext, useContext } from 'react';

// Whether the visitor is signed in. False until the session is known, a moment after the page has drawn, outside the
// site's layout (the dashboard, a story), and in the editor's preview (Preview), which shows what a visitor sees.
export const SignedInContext = createContext(false);

export const useIsSignedIn = () => useContext(SignedInContext);
