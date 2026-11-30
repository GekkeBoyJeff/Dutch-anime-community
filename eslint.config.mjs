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
							message: 'Importeer nooit uit src/app: eigen map = ./X, module = ../X, gedeeld = src/lib, src/hooks of src/materials.',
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