import { fileURLToPath } from 'node:url';

import { SCSS_LOAD_PATHS, SCSS_PRELUDE } from '../styles.config.mjs';

const srcDir = fileURLToPath(new URL('../src', import.meta.url));

// The address the Supabase client gets in Storybook: a reserved name that never exists (.invalid), so only Mock Service
// Worker answers.
const STORY_SUPABASE_URL = 'https://supabase.invalid';
// The public site a story's links point to (a survey's link, a page's address), so they read as they will on the site.
// Only a link: unlike Supabase, nothing in a story loads from it by itself.
const STORY_SITE_URL = 'https://dutchanimecommunity.nl';

// Storybook shows the pages in src/stories that explain the framework (MDX), then every component in src/materials on
// its own, with the stories next to it (<Name>.stories.tsx). It builds with Vite instead of Next.js, so the `@/` import
// alias and the Sass prelude are repeated here to make components compile exactly as they do in the app.
/** @type {import('@storybook/nextjs-vite').StorybookConfig} */
const config = {
	stories: [
		'../src/stories/**/*.mdx',
		'../src/materials/**/*.stories.tsx',
	],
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
			// Storybook never reaches a real Supabase: the client gets an address that does not exist, and Mock Service
			// Worker (.storybook/preview.tsx) answers what a story asks for, or refuses it. So a story shows the data it
			// lists, and a form or a save never reaches the test project. The Next.js plugin reads .env.local and writes
			// the real addresses in itself, so this one runs after it ('post'). It also gives the site's address, which
			// a build without .env.local (the deploy of Storybook) does not have.
			{
				name: 'storybook-addresses',
				enforce: 'post',
				config: () => ({
					define: {
						'process.env.NEXT_PUBLIC_SUPABASE_URL': JSON.stringify(STORY_SUPABASE_URL),
						'process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY': '"storybook"',
						'process.env.NEXT_PUBLIC_SITE_URL': JSON.stringify(STORY_SITE_URL),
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
	// The pages that explain the framework first, the developers' pages in the order they are read, then the components
	// from the smallest up.
	storySorts: [
		{
			order: [
				'Start here',
				'For designers',
				'For developers',
				[
					'1. Architecture',
					'2. Conventions',
					'3. Adding things',
					'4. Data and the cache',
					'5. Checks and deploy',
				],
				'Basics',
				'Components',
				'Forms',
				'ContentBlocks',
				'Structures',
				'Site',
				'Dashboard',
			],
		},
	],
};

export default config;
