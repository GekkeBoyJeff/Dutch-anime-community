import next from 'eslint-config-next/core-web-vitals';
import storybook from 'eslint-plugin-storybook';

// v16 ships a native flat config — spread it directly, no FlatCompat (that's what crashes on ESLint 9).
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
			// readable-code.md, "Code shape": give each part of a choice a name instead of a ternary in a ternary.
			'no-nested-ternary': 'error',
			// components.md rule 9: every picture goes through Media, so a bare <img> fails instead of warning.
			'@next/next/no-img-element': 'error',
		},
	},
	// readable-code.md, "Code shape": a plain `type`, never an `interface`. The TypeScript rules apply to TypeScript files,
	// where eslint-config-next registers their plugin.
	{
		files: ['**/*.{ts,tsx}'],
		rules: {
			'@typescript-eslint/consistent-type-definitions': ['error', 'type'],
		},
	},
	// Nothing imports from src/app through @/app: src/app holds the addresses, and everything else has a place of its own
	// by what it is (.claude/rules/placing-code.md, "Where a file goes").
	{
		files: ['src/**/*.{ts,tsx}'],
		rules: {
			'no-restricted-imports': [
				'error',
				{
					patterns: [
						{
							group: ['@/app', '@/app/*', '@/app/**'],
							message: 'Never import from src/app: where a file goes instead is in .claude/rules/placing-code.md.',
						},
					],
				},
			],
		},
	},
	// placing-code.md, "Who may import whom": src/lib and src/hooks never use a component or src/data at run time, only
	// their types (`import type`): a plain function and a hook without data stay free of both.
	{
		files: ['src/lib/**/*.{ts,tsx}', 'src/hooks/**/*.{ts,tsx}'],
		// src/lib/content has a block of its own below: one rule set twice for one file replaces instead of adding up.
		ignores: ['src/lib/content/**/*.{ts,tsx}'],
		rules: {
			'@typescript-eslint/no-restricted-imports': [
				'error',
				{
					patterns: [
						{
							group: ['@/materials/**'],
							allowTypeImports: true,
							message: 'src/lib and src/hooks import only the props type of a component (import type).',
						},
						{
							group: ['@/data/**'],
							allowTypeImports: true,
							message: 'src/lib and src/hooks import only types from src/data; loading belongs in src/data (placing-code.md).',
						},
					],
				},
			],
		},
	},
	// placing-code.md, "Who may import whom": src/lib/content may also use the block list and the *.editor.ts files at
	// run time, because the page editor's knowledge of blocks is built from them. Otherwise it is held like src/lib.
	{
		files: ['src/lib/content/**/*.{ts,tsx}'],
		rules: {
			'@typescript-eslint/no-restricted-imports': [
				'error',
				{
					patterns: [
						{
							regex: '^@/materials/(?!contentBlocks/contentBlocks$|.+\\.editor$)',
							allowTypeImports: true,
							message: 'src/lib imports only the props type of a component (import type); src/lib/content also the block list.',
						},
						{
							group: ['@/data/**'],
							allowTypeImports: true,
							message: 'src/lib imports only types from src/data; loading belongs in src/data (placing-code.md).',
						},
					],
				},
			],
		},
	},
	// components.md rule 5: only src/data calls Supabase. A content block, a subject's page or part and a site screen may
	// read src/data, but never the client itself: a block's loader and every query live in src/data.
	{
		files: [
			'src/materials/contentBlocks/**/*.{ts,tsx}',
			'src/materials/dashboard/[a-z]*/**/*.{ts,tsx}',
			'src/materials/site/**/*.{ts,tsx}',
		],
		rules: {
			'@typescript-eslint/no-restricted-imports': [
				'error',
				{
					paths: [
						{
							name: '@/data/supabase',
							message: 'Only src/data calls Supabase: read a query or call a save from there (placing-code.md).',
						},
					],
				},
			],
		},
	},
	// placing-code.md, "Who may import whom": a shape for any screen (the tiers, and a component folder directly in
	// src/materials/dashboard) reads no data; it takes it as props, and may name a type from src/data. The content blocks
	// are left out: a block's loader and the site's live numbers (useWhoGoes) come from src/data.
	{
		files: [
			'src/materials/{basics,components,forms,structures}/**/*.{ts,tsx}',
			'src/materials/dashboard/[A-Z]*/**/*.{ts,tsx}',
		],
		rules: {
			'@typescript-eslint/no-restricted-imports': [
				'error',
				{
					patterns: [
						{
							group: ['@/data/**'],
							allowTypeImports: true,
							message: 'A component for any screen takes its data as props; only a subject\'s page or part reads src/data (placing-code.md).',
						},
						{
							regex: '^@/materials/(dashboard/[a-z]|site/)',
							caseSensitive: true,
							message: 'A component for any screen never uses a subject\'s page or part or a site screen (placing-code.md).',
						},
					],
				},
			],
		},
	},
	// Serwist writes its service worker into public/ on a PWA build; a generated, minified
	// artifact has no author to fix its style. Same grouping as .gitignore:11-13.
	{ ignores: ['.next/**', 'out/**', 'docs/**', 'storybook-static/**', 'supabase/functions/**'] },
	...storybook.configs['flat/recommended'],
];

export default config;