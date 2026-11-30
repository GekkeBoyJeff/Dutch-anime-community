// What: the one Supabase client the browser uses, for signing in and for reading and writing data.
// Why: one client per tab means every component sees the same signed-in session. The site is a static export with no
// server of its own, so every read and write in the browser goes through this client.
// Use: const { error } = await getSupabase().from('costs').delete().eq('id', id);

// 'use client': this module belongs to the browser, where the signed-in session lives. The site's build, which runs
// without a browser, uses getBuildSupabase() in src/app/(site) instead.
'use client';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import type { Database } from '@/types/database.types';

// The key in it is the *publishable* key, which is meant to be public: anyone can read it from the
// page. It does not decide what someone may see or change. That is decided inside the database by
// Row Level Security (RLS) policies, which check who is signed in on every request.
// The secret key, which skips RLS, must never be used in the browser.

// Typed with the generated schema (src/types/database.types.ts, `npm run db:types`), so a table, column or
// function name that does not exist is a type error instead of a failed request.
let client: SupabaseClient<Database> | undefined;

// Returns the shared client, and creates it the first time. One client per tab, so every component
// sees the same signed-in session.
export const getSupabase = (): SupabaseClient<Database> => {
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
			// PKCE: after signing in, Discord sends the browser back with a one-time ?code=, and the client
			// trades that code for a session by itself (detectSessionInUrl). No server is needed for this.
			flowType: 'pkce',
			detectSessionInUrl: true,
			// Keeps the session in the browser, and renews it before it expires.
			persistSession: true,
			autoRefreshToken: true,
		},
	});

	return client;
};
