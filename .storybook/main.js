import { fileURLToPath } from 'node:url';

import { SCSS_LOAD_PATHS, SCSS_PRELUDE } from '../styles.config.mjs';

const srcDir = fileURLToPath(new URL('../src', import.meta.url));

// Storybook shows every component in src/materials on its own, with the stories next to it
// (<Name>.stories.tsx). It builds with Vite instead of Next.js, so the `@/` import alias and the Sass
// prelude are repeated here to make components compile exactly as they do in the app.
/** @type {import('@storybook/nextjs-vite').StorybookConfig} */
const config = {
	stories: ['../src/materials/**/*.stories.tsx'],
	// Files served in Storybook: the site's images and downloads from public/, plus the demo image and video the
	// stories show, which live in .storybook/public so they never ship with the site. Not all of public/: its
	// .htaccess holds the site's server rules, which on Storybook's own subdomain would forbid the frame every story is
	// shown in (frame-ancestors 'none').
	staticDirs: [
		{
			from: '../public/media',
			to: '/media',
		},
		{
			from: '../public/downloads',
			to: '/downloads',
		},
		'./public',
	],
	addons: [
		'@storybook/addon-docs',
		'@storybook/addon-a11y',
	],
	framework: {
		name: '@storybook/nextjs-vite',
		options: {},
	},
	viteFinal: async (viteConfig) => ({
		...viteConfig,
		// The Next.js plugin serves all of public/ through Vite as well; off, so only staticDirs above is copied.
		publicDir: false,
		plugins: [
			...(viteConfig.plugins ?? []),
			// A story shows plain data, so Storybook has no Supabase: without its address, a block that loads live data in
			// the browser (EventTimeline's who goes) shows what its props say, and a form never reaches the test project.
			// The Next.js plugin reads .env.local and writes the addresses in itself, so this one runs after it ('post').
			{
				name: 'storybook-without-supabase',
				enforce: 'post',
				config: () => ({
					define: {
						'process.env.NEXT_PUBLIC_SUPABASE_URL': '""',
						'process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY': '""',
					},
				}),
			},
		],
		resolve: {
			...viteConfig.resolve,
			alias: {
				...viteConfig.resolve?.alias,
				'@': srcDir,
			},
		},
		css: {
			...viteConfig.css,
			preprocessorOptions: {
				...viteConfig.css?.preprocessorOptions,
				scss: {
					loadPaths: SCSS_LOAD_PATHS,
					additionalData: SCSS_PRELUDE,
				},
			},
		},
	}),
	storySorts: [{ order: ['Basics', 'Components', 'Forms', 'ContentBlocks', 'Structures'] }],
};

export default config;
