// What: the Supabase client of the site's build, signed out.
// Why: the site is a static export: `next build` renders every page once, on the build machine, and reads what is
// published while it does. src/lib/supabase.ts is the browser's client (with a session); this one runs during the
// build, signed out, so it reads exactly what RLS gives anyone: what is published, nothing else. The publishable key is
// meant to be public, so it may be used here as in the browser.
// Use: const events = await loadSiteEvents(getBuildSupabase());

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import type { Database } from '@/types/database.types';

let client: SupabaseClient<Database> | undefined;

// Returns the build's client, and creates it the first time.
export const getBuildSupabase = (): SupabaseClient<Database> => {
	if (client) {
		return client;
	}

	const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
	const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

	if (!url || !publishableKey) {
		throw new Error('Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (see .env.example).');
	}

	client = createClient<Database>(url, publishableKey, {
		auth: {
			// Nobody signs in during a build: no session to keep or renew.
			persistSession: false,
			autoRefreshToken: false,
		},
		global: {
			// During `next build` Next.js keeps every answer of fetch in .next/cache and gives it again to the next build,
			// which would then show what was published before. 'no-store' always asks Supabase. The pages stay static
			// because the (site) layout sets dynamic = 'force-static'.
			fetch: (input, init) => fetch(input, {
				...init,
				cache: 'no-store',
			}),
		},
	});

	return client;
};
