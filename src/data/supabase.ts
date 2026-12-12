// What: the two Supabase clients: the browser's, for signing in and for reading and writing data, and the build's,
// signed out, for the pages `next build` renders.
// Why: the site is a static export with no server of its own. In the browser every read and write goes through one
// client per tab, so every component sees the same signed-in session. During the build, on the build machine, a
// signed-out client reads exactly what RLS gives anyone: what is published, nothing else.
// Use: const { data } = await getSupabase().from('costs').select('*').throwOnError(); in the browser, and
// loadSiteEvents(getBuildSupabase()) in the build.

// No 'use client' here: the build's server code calls getBuildSupabase(), and through a 'use client' file it would get
// a reference to the browser instead of the function. getSupabase() only runs in the browser, where it is called.

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import type { Database } from '@/types/database.types';

// The key is the *publishable* key, which is meant to be public: anyone can read it from the page. It does not decide
// what someone may see or change. That is decided inside the database by Row Level Security (RLS) policies, which
// check who is signed in on every request. The secret key, which skips RLS, must never be used here.
const getAddress = () => {
	const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
	const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

	if (!url || !publishableKey) {
		throw new Error('Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (see .env.example).');
	}

	return {
		url,
		publishableKey,
	};
};

// Typed with the generated schema (src/types/database.types.ts, `npm run db:types`), so a table, column or function
// name that does not exist is a type error instead of a failed request.
let browserClient: SupabaseClient<Database> | undefined;
let buildClient: SupabaseClient<Database> | undefined;

// Returns the browser's shared client, and creates it the first time.
export const getSupabase = (): SupabaseClient<Database> => {
	if (browserClient) {
		return browserClient;
	}

	const { url, publishableKey } = getAddress();

	browserClient = createClient<Database>(url, publishableKey, {
		auth: {
			// PKCE: after signing in, Discord sends the browser back with a one-time ?code=, and the client trades that
			// code for a session by itself (detectSessionInUrl). No server is needed for this.
			flowType: 'pkce',
			detectSessionInUrl: true,
			// Keeps the session in the browser, and renews it before it expires.
			persistSession: true,
			autoRefreshToken: true,
		},
	});

	return browserClient;
};

// Returns the build's client, and creates it the first time.
export const getBuildSupabase = (): SupabaseClient<Database> => {
	if (buildClient) {
		return buildClient;
	}

	const { url, publishableKey } = getAddress();

	buildClient = createClient<Database>(url, publishableKey, {
		auth: {
			// Nobody signs in during a build: no session to keep or renew.
			persistSession: false,
			autoRefreshToken: false,
		},
		global: {
			// During `next build` Next.js keeps every answer of fetch in .next/cache and gives it again to the next build,
			// which would then show what was published before. 'no-store' always asks Supabase. The pages stay static
			// because the (site) layout sets dynamic = 'force-static'. A route handler that reads data during the build (the
			// sitemap, the share cards) sets fetchCache = 'force-cache' instead, which overrules this: a deploy build starts
			// without .next and reads what is live, but a second build on your computer may show the first one's titles.
			fetch: (input, init) => fetch(input, {
				...init,
				cache: 'no-store',
			}),
		},
	});

	return buildClient;
};
