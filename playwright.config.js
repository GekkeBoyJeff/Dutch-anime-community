// What: the settings of the route tests (e2e/): a few routes a member walks through the real app, and every address of
// the dashboard opened once, in Chrome, on the local database.
// Why: signing in, saving and publishing go through the screens, the queries and the database's own rules at once, and no
// other test covers the three together. They run on the local database, so nothing reaches the test project or live.
// Use: supabase start (not only the database: signing in and files too), then npm run test:routes. It starts a dev
// server of its own; stop yours first, because two cannot share the .next folder.

import { defineConfig, devices } from 'playwright/test';

import { readLocalSupabase } from './e2e/localSupabase';

const SITE_URL = 'http://localhost:3200';
const supabase = readLocalSupabase();

export default defineConfig({
	testDir: 'e2e',
	globalSetup: './e2e/makeHome.js',
	// Out of sight of the search and of git, with the other caches.
	outputDir: 'node_modules/.cache/route-tests',
	// One after the other: they share one database and one dev server, which compiles a page when it is first opened.
	workers: 1,
	timeout: 60_000,
	expect: {
		timeout: 15_000,
	},
	// In GitHub a route that fails once may have met a slow runner; one that fails twice is broken.
	retries: process.env.CI ? 1 : 0,
	reporter: process.env.CI ? 'github' : 'list',
	use: {
		...devices['Desktop Chrome'],
		channel: 'chrome',
		baseURL: SITE_URL,
		locale: 'nl-NL',
		timezoneId: 'Europe/Amsterdam',
		trace: 'retain-on-failure',
	},
	webServer: {
		command: 'npx next dev -p 3200',
		url: `${SITE_URL}/robots.txt`,
		timeout: 120_000,
		// These win from .env.local, so the server never reaches a hosted project.
		env: {
			// Playwright hands on its own NODE_ENV, 'test', and then the login page leaves out the form for test accounts.
			NODE_ENV: 'development',
			// Starts without what an earlier run kept (next.config.mjs).
			IS_ROUTE_TEST: 'true',
			NEXT_PUBLIC_SUPABASE_URL: supabase.url,
			NEXT_PUBLIC_SUPABASE_ANON_KEY: supabase.publishableKey,
			NEXT_PUBLIC_SITE_URL: SITE_URL,
		},
	},
});
