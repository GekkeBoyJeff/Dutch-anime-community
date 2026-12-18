import query from '@tanstack/eslint-plugin-query';
import next from 'eslint-config-next/core-web-vitals';
import storybook from 'eslint-plugin-storybook';

// v16 ships a native flat config — spread it directly, no FlatCompat (that's what crashes on ESLint 9).
// placing-code.md, "Who may use whom": only src/data talks to Supabase. A rule set twice for one file replaces
// instead of adding up, so every import object outside src/data below takes these two bans into its own lists.
const supabasePackageBan = {
	group: ['@supabase/supabase-js'],
	allowTypeImports: true,
	message: 'Only src/data talks to Supabase; elsewhere only its types (import type, placing-code.md).',
};

const supabaseClientBan = {
	name: '@/data/supabase',
	message: 'Only src/data calls Supabase: read a query or call a save from there (placing-code.md).',
};

// A module holds everything of one subject (src/modules/<subject>/). What is shared by all of them knows none of them.
const moduleBan = {
	group: ['@/modules/**'],
	allowTypeImports: true,
	message: 'Shared code knows no subject: only a module, a content block or a route uses src/modules (placing-code.md).',
};

// A plain function or a hook of a module loads nothing and draws nothing, also not through another module.
const moduleDataBan = {
	regex: '^@/modules/[a-z]+/(?:data|pages|components)/',
	allowTypeImports: true,
	message: 'A function or a hook uses only types from a module\'s data, pages and components (placing-code.md).',
};

// The files longer than 300 lines when that limit came. Split one when you work in it, and take it off this list.
const TOO_LONG = [
	'src/app/dashboard/layout.tsx',
	'src/lib/dashboardModules.ts',
	'src/materials/basics/Icon/Icon.tsx',
	'src/materials/components/Menu/Menu.tsx',
	'src/materials/components/MenuPanel/MenuPanel.tsx',
	'src/materials/contentBlocks/EventDetail/EventDetail.tsx',
	'src/materials/contentBlocks/PictureSteps/PictureSteps.editor.ts',
	'src/materials/dashboard/DashboardHeader/DashboardHeader.tsx',
	'src/materials/dashboard/DashboardMenu/DashboardMenu.tsx',
	'src/materials/dashboard/DashboardSearch/DashboardSearch.tsx',
	'src/materials/dashboard/DataTable/DataTable.tsx',
	'src/materials/structures/Navigation/Navigation.tsx',
	'src/modules/access/pages/InternalRolesPage/InternalRolesPage.tsx',
	'src/modules/access/pages/RolePage/RolePage.tsx',
	'src/modules/cons/components/ConventionContacts/ConventionContacts.tsx',
	'src/modules/cons/components/ConventionDocuments/ConventionDocuments.tsx',
	'src/modules/cons/components/ConventionOverview/ConventionOverview.tsx',
	'src/modules/cons/data/conventions.ts',
	'src/modules/cons/pages/ConventionPage/ConventionPage.tsx',
	'src/modules/content/components/BlockList/BlockList.tsx',
	'src/modules/content/components/PostBodyEditor/PostBodyEditor.tsx',
	'src/modules/content/components/PostSettings/PostSettings.tsx',
	'src/modules/content/data/sitePages.ts',
	'src/modules/content/lib/pageChanges.ts',
	'src/modules/content/pages/MediaPage/MediaPage.tsx',
	'src/modules/content/pages/PageEditorPage/PageEditor.tsx',
	'src/modules/content/pages/PostPage/PostPage.tsx',
	'src/modules/content/pages/SitePagesPage/SitePagesPage.tsx',
	'src/modules/events/components/AfterCon/AfterCon.tsx',
	'src/modules/events/components/RosterTab/RosterTab.tsx',
	'src/modules/events/components/SignUpCard/SignUpCard.tsx',
	'src/modules/events/data/editionDraft.ts',
	'src/modules/events/data/eventDraft.ts',
	'src/modules/events/data/events.ts',
	'src/modules/events/data/siteEvents.ts',
	'src/modules/events/lib/buildRosterCalendar.ts',
	'src/modules/events/pages/BadgeScanPage/BadgeScanPage.tsx',
	'src/modules/events/pages/EventPage/EventPage.tsx',
	'src/modules/events/pages/NewEditionPage/NewEditionPage.tsx',
	'src/modules/events/pages/OwnBlocksPage/OwnBlocksPage.tsx',
	'src/modules/events/pages/PackingPage/PackingPage.tsx',
	'src/modules/events/pages/PlanEventPage/PlanEventPage.tsx',
	'src/modules/me/pages/OwnSupportPage/OwnSupportPage.tsx',
	'src/modules/members/components/CardViewer/CardViewer.tsx',
	'src/modules/members/components/MemberCard/MemberCard.tsx',
	'src/modules/messages/components/MessageComposer/MessageComposer.tsx',
	'src/modules/messages/components/MessageConversation/MessageConversation.tsx',
	'src/modules/messages/pages/MailClosingPage/MailClosingPage.tsx',
	'src/modules/messages/pages/MailPage/MailPage.tsx',
	'src/modules/money/components/CostsOfYear/CostsOfYear.tsx',
	'src/modules/money/pages/ClaimsPage/ClaimsPage.tsx',
	'src/modules/pictionary/components/AnimeChooser/AnimeChooser.tsx',
	'src/modules/pictionary/components/PictionaryPublicScreen/PictionaryPublicScreen.tsx',
	'src/modules/pictionary/components/RoundDrawing/RoundDrawing.tsx',
	'src/modules/pictionary/lib/searchAnime.ts',
	'src/modules/pictionary/pages/AnimeLibraryPage/AnimeLibraryPage.tsx',
	'src/modules/pictionary/pages/PictionaryPage/PictionaryPage.tsx',
	'src/modules/start/components/LeadersStart/LeadersStart.tsx',
	'src/modules/start/pages/StartPage/StartPage.tsx',
	'src/modules/surveys/components/SurveyForm/SurveyForm.tsx',
	'src/modules/surveys/components/SurveyQuestionFields/SurveyQuestionFields.tsx',
	'src/modules/surveys/components/SurveyReport/SurveyReport.tsx',
	'src/modules/surveys/components/SurveyResults/SurveyResults.tsx',
	'src/modules/surveys/data/surveys.ts',
	'src/modules/surveys/pages/SurveyEditorPage/SurveyEditorPage.tsx',
];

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
	// by what it is (.claude/rules/placing-code.md).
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
	// placing-code.md, "Who may use whom": src/lib and src/hooks never use a component or src/data at run time, only
	// their types (`import type`): a plain function and a hook without data stay free of both.
	{
		files: ['src/lib/**/*.{ts,tsx}', 'src/hooks/**/*.{ts,tsx}', 'src/modules/*/{lib,hooks}/**/*.{ts,tsx}'],
		// src/modules/content/lib has a block of its own below: one rule set twice for one file replaces instead of adding up.
		ignores: ['src/modules/content/lib/**/*.{ts,tsx}'],
		rules: {
			'@typescript-eslint/no-restricted-imports': [
				'error',
				{
					patterns: [
						supabasePackageBan,
						moduleDataBan,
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
	// placing-code.md, "Who may use whom": src/modules/content/lib may also use the block list and the *.editor.ts files at
	// run time, because the page editor's knowledge of blocks is built from them. Otherwise it is held like src/lib.
	{
		files: ['src/modules/content/lib/**/*.{ts,tsx}'],
		rules: {
			'@typescript-eslint/no-restricted-imports': [
				'error',
				{
					patterns: [
						supabasePackageBan,
						moduleDataBan,
						{
							regex: '^@/materials/(?!contentBlocks/contentBlocks$|.+\\.editor$)',
							caseSensitive: true,
							allowTypeImports: true,
							message: 'src/lib imports only the props type of a component (import type); src/modules/content/lib also the block list.',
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
	// The shared functions, hooks and addresses, held like the block above and kept apart from every module.
	{
		files: ['src/lib/*.{ts,tsx}', 'src/lib/urls/*.ts', 'src/hooks/*.{ts,tsx}'],
		rules: {
			'@typescript-eslint/no-restricted-imports': [
				'error',
				{
					patterns: [
						supabasePackageBan,
						moduleBan,
						{
							group: ['@/materials/**', '@/data/**'],
							allowTypeImports: true,
							message: 'src/lib and src/hooks import only types from a component or from src/data (placing-code.md).',
						},
					],
				},
			],
		},
	},
	// components.md, "A shape and a subject's part": only src/data calls Supabase. A content block, a subject's page or part and a site screen may
	// read src/data, but never the client itself: a block's loader and every query live in src/data. Only a route
	// imports a page component (placing-code.md, "Who may use whom"); DashboardPage and PlaceholderPage are frames.
	{
		files: [
			'src/materials/contentBlocks/**/*.{ts,tsx}',
			'src/modules/*/{pages,components}/**/*.{ts,tsx}',
		],
		rules: {
			'@typescript-eslint/no-restricted-imports': [
				'error',
				{
					paths: [
						supabaseClientBan,
					],
					patterns: [
						supabasePackageBan,
						{
							regex: '^@/(?:materials|modules)/(?:[^/]+/)*(?!(?:Dashboard|Placeholder)Page/)[A-Z][A-Za-z]*Page/[A-Z][A-Za-z]*Page$',
							caseSensitive: true,
							message: 'Only a route file imports a page component (placing-code.md, "Who may use whom").',
						},
					],
				},
			],
		},
	},
	// placing-code.md, "Who may use whom": src/data loads and saves; a component or a hook it may name only as a type.
	{
		files: ['src/data/**/*.{ts,tsx}', 'src/modules/*/data/**/*.{ts,tsx}'],
		ignores: ['src/modules/{content,events}/data/**/*.{ts,tsx}'],
		rules: {
			'@typescript-eslint/no-restricted-imports': [
				'error',
				{
					patterns: [
						{
							group: ['@/materials/**', '@/hooks/**'],
							allowTypeImports: true,
							message: 'src/data imports a component or a hook only as a type (import type, placing-code.md).',
						},
					],
				},
			],
		},
	},
	// The shared part of the data layer (the client, useSave, the cache), held like the block above and kept apart from
	// every module.
	{
		files: ['src/data/*.{ts,tsx}'],
		rules: {
			'@typescript-eslint/no-restricted-imports': [
				'error',
				{
					patterns: [
						moduleBan,
						{
							group: ['@/materials/**', '@/hooks/**'],
							allowTypeImports: true,
							message: 'src/data imports a component or a hook only as a type (import type, placing-code.md).',
						},
					],
				},
			],
		},
	},
	// placing-code.md, "Who may use whom": modules/content and modules/events may also use the block list and the
	// *.editor.ts files at run time, because the live page and the preview fill their blocks from it. Otherwise they are
	// held like the rest of src/data.
	{
		files: ['src/modules/{content,events}/data/**/*.{ts,tsx}'],
		rules: {
			'@typescript-eslint/no-restricted-imports': [
				'error',
				{
					patterns: [
						{
							regex: '^@/materials/(?!contentBlocks/contentBlocks$|.+\\.editor$)',
							caseSensitive: true,
							allowTypeImports: true,
							message: 'src/data imports a component only as a type (import type); modules/content and modules/events also the block list.',
						},
						{
							group: ['@/hooks/**'],
							allowTypeImports: true,
							message: 'src/data imports a hook only as a type (import type, placing-code.md).',
						},
					],
				},
			],
		},
	},
	// placing-code.md, "Who may use whom": a shape for any screen (the tiers, and a component folder directly in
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
						supabasePackageBan,
						moduleBan,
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
	// placing-code.md, "Who may use whom": what lies outside src/data, src/lib, src/hooks and src/materials (the routes
	// in src/app, the types, the design system, the service worker) never calls Supabase either.
	{
		files: ['src/**/*.{ts,tsx}'],
		ignores: ['src/data/**', 'src/lib/**', 'src/hooks/**', 'src/materials/**', 'src/modules/**'],
		rules: {
			'@typescript-eslint/no-restricted-imports': [
				'error',
				{
					paths: [
						supabaseClientBan,
					],
					patterns: [
						supabasePackageBan,
					],
				},
			],
		},
	},
	// Only src/data talks to the network: a request to an outside service is a loader in src/data (placing-code.md).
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
							message: 'Only src/data talks to the network: put the request in a loader there (placing-code.md).',
						},
					],
					// Also window.fetch, self.fetch and globalThis.fetch.
					checkGlobalObject: true,
				},
			],
		},
	},
	// placing-code.md, "In a module": one component per file, at most 300 lines, so a file can be read in one go. The files
	// that were longer when this rule came are listed above; that list may only get shorter.
	{
		files: ['src/**/*.{ts,tsx}'],
		ignores: ['**/*.stories.tsx', '**/*.test.ts', 'src/types/**', ...TOO_LONG],
		rules: {
			'max-lines': ['error', { max: 300, skipBlankLines: true, skipComments: true }],
		},
	},
	// Serwist writes its service worker into public/ on a PWA build; a generated, minified
	// artifact has no author to fix its style. Same grouping as .gitignore:11-13.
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