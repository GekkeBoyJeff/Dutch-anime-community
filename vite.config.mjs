// The project's Vite config, which Storybook and Vitest read (the site builds with Next.js); the rest of Storybook's Vite
// settings are in .storybook/main.js (viteFinal). Storybook 11 copies a project's public/ into the built Storybook unless
// this file says publicDir: false: it does not read that from viteFinal. The site's public/ holds its .htaccess, whose
// rules (frame-ancestors 'none') on Storybook's own subdomain forbid the frame every story is shown in; main.js serves
// only the folders Storybook needs (staticDirs). Vitest finds the `@/` imports of the code a test runs the way
// TypeScript does, through the paths in tsconfig.json.
import { defineConfig } from 'vite';

export default defineConfig({
	publicDir: false,
	resolve: {
		tsconfigPaths: true,
	},
});
