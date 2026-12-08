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
	// Nothing imports from src/app: a page's own parts are imported as ./X, a module's shared parts as ../X, and what
	// several modules share lives in src/lib, src/hooks or src/materials, so every import shows where its file is.
	{
		files: ['src/**/*.{ts,tsx}'],
		rules: {
			'no-restricted-imports': [
				'error',
				{
					patterns: [
						{
							group: ['@/app', '@/app/*', '@/app/**'],
							message: 'Never import from src/app: own folder = ./X, module = ../X, shared = src/lib, src/hooks or src/materials.',
						},
					],
				},
			],
		},
	},
	// placing-code.md, "Imports": src/lib and src/hooks never use a component, only its props type (`import type`).
	{
		files: ['src/lib/**/*.{ts,tsx}', 'src/hooks/**/*.{ts,tsx}'],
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
					],
				},
			],
		},
	},
	// components.md rule 5: the page loads, the component shows. A component never calls Supabase; a content block's
	// own loader is the exception, as content-blocks.md says.
	{
		files: ['src/materials/**/*.{ts,tsx}'],
		ignores: ['src/materials/contentBlocks/**'],
		rules: {
			'@typescript-eslint/no-restricted-imports': [
				'error',
				{
					paths: [
						{
							name: '@/lib/supabase',
							message: 'A component never calls Supabase: the page loads the data and passes it as props.',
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