// The project's Vite config, which Storybook and Vitest read (the site builds with Next.js); the rest of Storybook's Vite
// settings are in .storybook/main.js (viteFinal). Storybook 11 copies a project's public/ into the built Storybook unless
// this file says publicDir: false: it does not read that from viteFinal. main.js serves only the folders Storybook needs
// (staticDirs). Storybook and Vitest find the `@/` imports here, in src/ as jsconfig.json's paths say; an alias, because
// Vite reads no jsconfig.json.
//
// Vitest runs two kinds of tests. `unit`: every *.test.js beside the file it tests (*.test.ts beside a data file, and
// beside an Edge Function, where it tests the schema of what that function receives, or runs the function itself with
// the packages it imports replaced). `stories`: opens every story once in Chrome, and fails when one throws while it is
// drawn. It uses the Chrome that is already there, on a computer and in GitHub, so nothing has to be downloaded.
import { fileURLToPath } from 'node:url';

import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vite';

export default defineConfig({
	publicDir: false,
	resolve: {
		alias: {
			'@': fileURLToPath(new URL('./src', import.meta.url)),
		},
	},
	test: {
		projects: [
			{
				extends: true,
				test: {
					name: 'unit',
					include: ['src/**/*.test.{js,ts}', 'supabase/functions/**/*.test.ts'],
				},
			},
			{
				extends: true,
				plugins: [storybookTest()],
				test: {
					name: 'stories',
					browser: {
						enabled: true,
						headless: true,
						provider: playwright({
							launchOptions: {
								channel: 'chrome',
							},
						}),
						instances: [
							{
								browser: 'chromium',
							},
						],
					},
				},
			},
		],
	},
});
