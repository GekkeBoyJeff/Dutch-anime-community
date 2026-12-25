import { readdirSync } from 'node:fs';

import query from '@tanstack/eslint-plugin-query';
import next from 'eslint-config-next/core-web-vitals';
import storybook from 'eslint-plugin-storybook';

// v16 ships a native flat config: spread it directly, no FlatCompat (that's what crashes on ESLint 9).
// Who may use whom (.claude/rules/placing-code.md): app → modules → materials → shared code (data, hooks, lib); the arrow
// means "uses". Each ban below is one thing a file may not import, a type in a data file included.
const ban = (pattern, message) => ({
	...pattern,
	message: `${message} See placing-code.md, "Who may use whom".`,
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
// Only a route imports from the folder of a screen. A file in that folder may also reach the rest of its own folder.
const pageFolders = (ownFolder) => ({
	regex: `^@/modules/${ownFolder ? `(?!${ownFolder}/)` : ''}[a-z]+/pages/`,
	message: 'Only a route in src/app imports from a page\'s folder. What a second screen needs goes to components/, lib/ or hooks/ of its subject; the type of what a loader returns or a save takes goes to its data file.',
});
// What every file in src may not import, by the folder it stands in: src/app, a path up, and the folder of a screen
// (but its own). A route and the two lists of stylesheets do import from the folder of a screen.
const folderBans = (ownFolder) => [APP, pageFolders(ownFolder), FOLDER_ABOVE];
const ROUTE_BANS = [APP, FOLDER_ABOVE];
// The code: JavaScript, and the data files and src/types, which are TypeScript.
const CODE = '{js,jsx,ts}';
// A function or a hook that stands loose beside its screen.
const LOOSE_SCREEN_FILES = ['src/modules/*/pages/**/*.js'];
const STYLESHEET_LISTS = ['src/design-system/globalStyles.js', 'src/design-system/dashboardStyles.js'];

// The bans for a set of files: those of its layer and those of its folder, in one rule. ESLint keeps only the options
// of the last set that matches a file, so every set carries all the bans that hold for its files, and a set for fewer
// files comes after the set for more.
const limitImports = (files, patterns, { ignores = [], paths = [], folder = folderBans() } = {}) => ({
	files,
	ignores,
	rules: {
		'no-restricted-imports': ['error', { paths, patterns: [...folder, ...patterns] }],
	},
});

const BLOCKS_AND_SCREENS = [SUPABASE_PACKAGE];
const LOOSE_BESIDE_A_SCREEN = [SUPABASE_PACKAGE, MODULE_INSIDE, MATERIALS, DATA];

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
		// The `@/` imports are this project's own (jsconfig.json). The resolver of the import rules looks for `@/` in a
		// tsconfig.json, which a JavaScript project does not have: it reads jsconfig.json instead, and also opens .jsx
		// files and the data files (.ts). The import rules read the names a file exports from a .js, .jsx or .mjs
		// file, and from a .ts file through the parser eslint-config-next gives them.
		settings: {
			'import/resolver': { typescript: { project: './jsconfig.json' } },
			'import/extensions': ['.js', '.jsx', '.mjs'],
		},
	},
	// What only ESLint says of a JavaScript file (the build of the site and of Storybook sees a missing file too). For
	// the TypeScript files the type check says all of it, so these hold for the JavaScript files only.
	{
		files: ['**/*.{js,jsx,mjs}'],
		rules: {
			// A name a file does not export (also as its default, or read from `import * as`), or a path to a file that does
			// not exist.
			'import/named': 'error',
			'import/default': 'error',
			'import/namespace': 'error',
			'import/no-unresolved': 'error',
			// A name that does not exist in the file: a typing mistake in a variable, or an import that was forgotten.
			'no-undef': 'error',
			// The rules of ESLint's own recommended set for what the type check says of a TypeScript file: a key written
			// twice in one object, a const or an import that gets a new value, code after a return, `!a in b`, a getter that
			// returns nothing, and the like.
			'constructor-super': 'error',
			'getter-return': 'error',
			'no-class-assign': 'error',
			'no-const-assign': 'error',
			'no-dupe-args': 'error',
			'no-dupe-class-members': 'error',
			'no-dupe-keys': 'error',
			'no-func-assign': 'error',
			'no-import-assign': 'error',
			'no-new-native-nonconstructor': 'error',
			'no-obj-calls': 'error',
			'no-redeclare': 'error',
			'no-setter-return': 'error',
			'no-this-before-super': 'error',
			'no-unreachable': 'error',
			'no-unsafe-negation': 'error',
			'no-with': 'error',
			// JSX only in a .jsx file: the extension says what a file is (a component, or a function or a hook), and the bans
			// below, npm run shapes and Storybook go by it.
			'react/jsx-filename-extension': 'error',
		},
	},
	// readable-code.md, "Shape": a plain `type`, never an `interface`, in the TypeScript files, where
	// eslint-config-next registers the TypeScript rules.
	{
		files: ['**/*.ts'],
		rules: {
			'@typescript-eslint/consistent-type-definitions': ['error', 'type'],
		},
	},
	// Every file in src: nothing from src/app, no path up, nothing from the folder of a screen.
	limitImports([`src/**/*.${CODE}`], []),
	limitImports([`src/lib/**/*.${CODE}`, `src/hooks/**/*.${CODE}`], [SUPABASE_PACKAGE, MODULES, MATERIALS, DATA]),
	limitImports([`src/data/**/*.${CODE}`], [MODULES, MATERIALS, HOOKS]),
	// The shapes, and a part that stands in the folder of the one block that draws it; the blocks of the site are below,
	// because they load through a module.
	limitImports(
		[`src/materials/{basics,components,forms,structures,dashboard}/**/*.${CODE}`, `src/materials/contentBlocks/*/*/**/*.${CODE}`],
		[SUPABASE_PACKAGE, MODULES, DATA],
	),
	limitImports(
		[`src/materials/contentBlocks/**/*.${CODE}`, `src/modules/*/{pages,components}/**/*.${CODE}`],
		BLOCKS_AND_SCREENS,
		{ ignores: ['src/materials/contentBlocks/*/*/**', ...LOOSE_SCREEN_FILES], paths: [SUPABASE_CLIENT] },
	),
	// A function or a hook that stands beside its screen keeps the bans of lib/ and hooks/.
	limitImports(LOOSE_SCREEN_FILES, LOOSE_BESIDE_A_SCREEN),
	// What stands in the folder of a screen may also reach the rest of that folder.
	...SCREEN_FOLDERS.flatMap((folder) => [
		limitImports([`src/modules/${folder}/**/*.jsx`], BLOCKS_AND_SCREENS, { paths: [SUPABASE_CLIENT], folder: folderBans(folder) }),
		limitImports([`src/modules/${folder}/**/*.js`], LOOSE_BESIDE_A_SCREEN, { folder: folderBans(folder) }),
	]),
	// "Inhoud" may read the list of blocks: the page editor and the site are built from it.
	limitImports([`src/modules/*/{lib,hooks}/**/*.${CODE}`], [SUPABASE_PACKAGE, MODULE_INSIDE, MATERIALS, DATA], { ignores: ['src/modules/content/lib/**'] }),
	limitImports([`src/modules/content/lib/**/*.${CODE}`], [SUPABASE_PACKAGE, MODULE_INSIDE, MATERIALS_BUT_BLOCKS, DATA]),
	limitImports([`src/modules/*/data/**/*.${CODE}`], [MODULE_SCREENS, MATERIALS, HOOKS], { ignores: ['src/modules/content/data/**'] }),
	limitImports([`src/modules/content/data/**/*.${CODE}`], [MODULE_SCREENS, MATERIALS_BUT_BLOCKS, HOOKS]),
	// A schema imports only from src/materials (another schema, or the list of values beside its component): npm run
	// check and Storybook read it, never the site (.claude/rules/components.md, "Schemas").
	{
		files: ['src/materials/**/*.schema.js'],
		rules: {
			'no-restricted-imports': ['error', {
				patterns: [{
					regex: '^(?!@/materials/)',
					message: 'A schema imports only from src/materials: another schema, or the list of values beside its component. npm run check and Storybook read it, never the site. See .claude/rules/components.md, "Schemas".',
				}],
			}],
		},
	},
	// The routes, the types, the design system and the service worker; a route and the two lists of stylesheets may
	// import from the folder of a screen.
	limitImports([`src/{types,design-system}/**/*.${CODE}`, 'src/*.js'], [SUPABASE_PACKAGE], { ignores: STYLESHEET_LISTS, paths: [SUPABASE_CLIENT] }),
	limitImports([`src/app/**/*.${CODE}`, ...STYLESHEET_LISTS], [SUPABASE_PACKAGE], { paths: [SUPABASE_CLIENT], folder: ROUTE_BANS }),
	// Only a data folder talks to the network: a request to an outside service is a loader there (placing-code.md).
	{
		files: [`src/**/*.${CODE}`],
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
