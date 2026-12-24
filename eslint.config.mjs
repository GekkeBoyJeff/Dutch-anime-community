import { readdirSync } from 'node:fs';

import query from '@tanstack/eslint-plugin-query';
import next from 'eslint-config-next/core-web-vitals';
import storybook from 'eslint-plugin-storybook';

// v16 ships a native flat config: spread it directly, no FlatCompat (that's what crashes on ESLint 9).
// Who may use whom (.claude/rules/placing-code.md): app → modules → materials → shared code (data, hooks, lib); the arrow
// means "uses". Each ban below
// is one thing a file may not import at run time; a type may come from anywhere, because it is gone once the site is built.
// The folder of a page is the one exception, further down: from there not even a type.
const ban = (pattern, message) => ({
	...pattern,
	allowTypeImports: true,
	message: `${message} A type is fine (import type). See placing-code.md, "Who may use whom".`,
});

const SUPABASE_PACKAGE = ban({ group: ['@supabase/supabase-js'] }, 'Only a data folder talks to Supabase.');
const MODULES = ban({ group: ['@/modules/**'] }, 'Shared code knows no subject: what needs one belongs in that subject\'s module.');
const MODULE_INSIDE = ban({ regex: '^@/modules/[a-z]+/(?:data|pages|components)/' }, 'A function or a hook loads nothing and draws nothing: give it what it needs as an argument.');
const MODULE_SCREENS = ban({ regex: '^@/modules/[a-z]+/(?:pages|components|hooks)/' }, 'A loader returns data and draws nothing.');
const MATERIALS = ban({ group: ['@/materials/**'] }, 'This file draws nothing, so it uses no component.');
const MATERIALS_BUT_BLOCKS = ban({ regex: '^@/materials/(?!contentBlocks/contentBlocks$|.+\\.editor$)' }, 'This file draws nothing, so it uses no component; only the list of blocks and their editor files.');
const DATA = ban({ group: ['@/data/**'] }, 'This file loads nothing: the page reads a query from a data folder and passes on what it gives.');
const HOOKS = ban({ group: ['@/hooks/**'] }, 'A loader is no component, so it uses no hook.');

const SUPABASE_CLIENT = {
	name: '@/data/supabase',
	message: 'Only a data folder talks to Supabase: read a query or call a save from the module\'s data/.',
};

const APP = {
	group: ['@/app', '@/app/*', '@/app/**'],
	message: 'Never import from src/app: where a file goes instead is in .claude/rules/placing-code.md.',
};
// A file reaches down with ./ and everything else by its address from @/ , never up.
const FOLDER_ABOVE = {
	regex: '(?:^|/)\\.\\.(?:/|$)',
	message: 'No path that goes up a folder: import it by its address from @/ .',
};
// Each screen folder, as members/pages/DossierPage.
const SCREEN_FOLDERS = readdirSync(new URL('src/modules/', import.meta.url), { recursive: true })
	.filter((path) => /^[a-z]+\/pages\/[A-Z][A-Za-z]*Page$/.test(path));
// Only a route imports from the folder of a screen, a type included. A file in that folder may also reach the rest of
// its own folder.
const pageFolders = (ownFolder) => ({
	regex: `^@/modules/${ownFolder ? `(?!${ownFolder}/)` : ''}[a-z]+/pages/`,
	message: 'Only a route in src/app imports from a page\'s folder, not even a type. What a second screen needs goes to components/, lib/ or hooks/ of its subject; the type of what a loader returns or a save takes goes to its data file.',
});
// A function or a hook that stands loose beside its screen.
const LOOSE_SCREEN_FILES = ['src/modules/*/pages/**/*.ts'];

// The bans for a set of files. ESLint takes only the last set that matches a file, so no file may be in two of them.
const limitImports = (files, patterns, { ignores = [], paths = [] } = {}) => ({
	files,
	ignores,
	rules: {
		'@typescript-eslint/no-restricted-imports': ['error', { paths, patterns }],
	},
});

// The same for the bans that hold for a type too. Here a later set takes the place of an earlier one for its files.
const restrictImports = (files, patterns) => ({
	files,
	rules: {
		'no-restricted-imports': ['error', { patterns }],
	},
});

const config = [
	...next,
	{
		rules: {
			// House style: every function is an arrow function assigned to a const — components included.
			'react/function-component-definition': [
				'error',
				{ namedComponents: 'arrow-function', unnamedComponents: 'arrow-function' },
			],
			// Disallow `function` declarations everywhere else too (helpers, exports); arrow consts only.
			'func-style': ['error', 'expression', { allowArrowFunctions: true }],
			'import/order': [
				'error',
				{
					groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index'],
					'newlines-between': 'always',
					alphabetize: { order: 'asc', caseInsensitive: true },
				},
			],
			// readable-code.md, "Shape": give each part of a choice a name instead of a ternary in a ternary.
			'no-nested-ternary': 'error',
			// components.md, "What goes through one component": a bare <img> fails instead of warning.
			'@next/next/no-img-element': 'error',
		},
	},
	// readable-code.md, "Shape": a plain `type`, never an `interface`. The TypeScript rules apply to TypeScript files,
	// where eslint-config-next registers their plugin.
	{
		files: ['**/*.{ts,tsx}'],
		rules: {
			'@typescript-eslint/consistent-type-definitions': ['error', 'type'],
		},
	},
	// Nothing imports from src/app through @/app: src/app holds the addresses, and everything else has a place of its own
	// by what it is (.claude/rules/placing-code.md). No path goes up a folder, and what stands in the folder of a screen is
	// that screen's alone.
	restrictImports(['src/**/*.{ts,tsx}'], [APP, pageFolders(), FOLDER_ABOVE]),
	...SCREEN_FOLDERS.map((folder) => restrictImports([`src/modules/${folder}/**/*.{ts,tsx}`], [APP, pageFolders(folder), FOLDER_ABOVE])),
	// The ones that do import from a page's folder: a route and the two lists of stylesheets.
	restrictImports(['src/app/**/*.{ts,tsx}', 'src/design-system/{globalStyles,dashboardStyles}.ts'], [APP, FOLDER_ABOVE]),
	limitImports(['src/lib/**/*.{ts,tsx}', 'src/hooks/**/*.{ts,tsx}'], [SUPABASE_PACKAGE, MODULES, MATERIALS, DATA]),
	limitImports(['src/data/**/*.{ts,tsx}'], [MODULES, MATERIALS, HOOKS]),
	// The shapes, and a part that stands in the folder of the one block that draws it; the blocks of the site are below,
	// because they load through a module.
	limitImports(
		['src/materials/{basics,components,forms,structures,dashboard}/**/*.{ts,tsx}', 'src/materials/contentBlocks/*/*/**/*.{ts,tsx}'],
		[SUPABASE_PACKAGE, MODULES, DATA],
	),
	limitImports(
		['src/materials/contentBlocks/**/*.{ts,tsx}', 'src/modules/*/{pages,components}/**/*.{ts,tsx}'],
		[SUPABASE_PACKAGE],
		{ ignores: ['src/materials/contentBlocks/*/*/**', ...LOOSE_SCREEN_FILES], paths: [SUPABASE_CLIENT] },
	),
	// A function or a hook that stands beside its screen keeps the bans of lib/ and hooks/.
	limitImports(LOOSE_SCREEN_FILES, [SUPABASE_PACKAGE, MODULE_INSIDE, MATERIALS, DATA]),
	// "Inhoud" may read the list of blocks: the page editor and the site are built from it.
	limitImports(['src/modules/*/{lib,hooks}/**/*.{ts,tsx}'], [SUPABASE_PACKAGE, MODULE_INSIDE, MATERIALS, DATA], { ignores: ['src/modules/content/lib/**'] }),
	limitImports(['src/modules/content/lib/**/*.{ts,tsx}'], [SUPABASE_PACKAGE, MODULE_INSIDE, MATERIALS_BUT_BLOCKS, DATA]),
	limitImports(['src/modules/*/data/**/*.{ts,tsx}'], [MODULE_SCREENS, MATERIALS, HOOKS], { ignores: ['src/modules/content/data/**'] }),
	limitImports(['src/modules/content/data/**/*.{ts,tsx}'], [MODULE_SCREENS, MATERIALS_BUT_BLOCKS, HOOKS]),
	// A schema imports only from src/materials (another schema, or a list its component exports): npm run check and
	// Storybook read it, never the site (.claude/rules/components.md, "Schemas").
	{
		files: ['src/materials/**/*.schema.js'],
		rules: {
			'no-restricted-imports': ['error', {
				patterns: [{
					regex: '^(?!@/materials/)',
					message: 'A schema imports only from src/materials: another schema, or a list of values its component exports. npm run check and Storybook read it, never the site. See .claude/rules/components.md, "Schemas".',
				}],
			}],
		},
	},
	// The routes, the types, the design system and the service worker.
	limitImports(['src/{app,types,design-system}/**/*.{ts,tsx}', 'src/*.ts'], [SUPABASE_PACKAGE], { paths: [SUPABASE_CLIENT] }),
	// Only a data folder talks to the network: a request to an outside service is a loader there (placing-code.md).
	{
		files: ['src/**/*.{ts,tsx}'],
		ignores: ['src/data/**', 'src/modules/*/data/**'],
		rules: {
			'no-restricted-globals': [
				'error',
				{
					globals: [
						{
							name: 'fetch',
							message: 'Only a data folder talks to the network: put the request in a loader there (placing-code.md).',
						},
					],
					// Also window.fetch, self.fetch and globalThis.fetch.
					checkGlobalObject: true,
				},
			],
		},
	},
	// Built output, the notes outside git and the Edge Functions (Deno, with imports of their own): not ours to lint.
	{ ignores: ['.next/**', 'out/**', 'docs/**', 'storybook-static/**', 'supabase/functions/**'] },
	...storybook.configs['flat/recommended'],
	// Mistakes with TanStack Query that show only later, such as a value the loader uses but the query's key does not name:
	// the cache then gives one person's answer for another.
	...query.configs['flat/recommended'],
	{
		rules: {
			// Who is signed in (own, ownMemberId, and the map of what they may open) is left out of the keys: the dashboard's
			// cache belongs to one member and goes when they sign out, so it never holds another member's answer.
			'@tanstack/query/exhaustive-deps': ['error', { allowlist: { variables: ['own', 'ownMemberId', 'map'] } }],
			// Takes an object or a list that is spread for a query's result.
			'@tanstack/query/no-rest-destructuring': 'off',
		},
	},
];

export default config;