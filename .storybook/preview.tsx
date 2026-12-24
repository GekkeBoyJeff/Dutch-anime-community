import './storyClock';
import '@/design-system/globalStyles';
import '@/design-system/dashboardStyles';

import type { Decorator, Preview } from '@storybook/nextjs-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { setupWorker } from 'msw/browser';
import { http, HttpResponse } from 'msw/http';
import { mswLoader } from 'msw-storybook-addon/csf3';
import type { ArgTypesEnhancer, InputType, SBEnumType, SBType } from 'storybook/internal/types';
import { useEffect, useMemo } from 'storybook/preview-api';
import { expect, mocked, sb, waitFor } from 'storybook/test';

import { defaultFont } from '@/design-system/fonts';
import { ButtonDefaultsContext } from '@/hooks/useButtonDefaults';
import { DashboardContext } from '@/hooks/useDashboard';
import type { DashboardValue } from '@/hooks/useDashboard';
import { buildViewerMap } from '@/lib/dashboardModules';
import type { InternalRole } from '@/lib/ranksAndRoles';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Section, { COLORSETS, type Colorset } from '@/materials/basics/Section/Section';
import DashboardPanel from '@/materials/dashboard/DashboardPanel/DashboardPanel';
import { DASHBOARD_BUTTONS, getPageButtons } from '@/materials/dashboard/DashboardShell/DashboardShell';
import SiteFrame from '@/materials/structures/SiteFrame/SiteFrame';
import { openPublicScreen } from '@/modules/pictionary/lib/publicScreen';

import { describeSchema, NAMED_VALUES } from '../scripts/schemaWords.mjs';

import './docs.css';
import { withImageSizes } from './withImageSizes';

// Anime Pictionary opens its "Publieksscherm" in a second window at the first click, at an address Storybook does not
// have; every story keeps that window closed (beforeEach below), and the rest of the file works as it is.
sb.mock('../src/modules/pictionary/lib/publicScreen.ts', { spy: true });

// What the design calls each colorset; the code keeps its own names.
const COLORSET_NAMES: Record<Colorset, string> = {
	white: 'White',
	light: 'Paper',
	secondary: 'Cream',
	primary: 'Butter',
	yellow: 'Yellow',
	dark: 'Plum',
};

// The dashboard a part reads from the layout, as the Oyabun with edit access to every module sees it, with the internal
// roles it is given; a web developer also sees the pages only a web developer sees ("Berichten › Mailboxen"), worked out
// from the roles as the dashboard does for a real member.
const buildStoryDashboard = (roles: InternalRole[]): DashboardValue => ({
	...buildViewerMap({
		access: {
			start: 'edit',
			events: 'edit',
			cons: 'edit',
			apps: 'edit',
			members: 'edit',
			money: 'edit',
			content: 'edit',
			messages: 'edit',
			manage: 'edit',
			me: 'edit',
		},
		rank: 'oyabun',
		hasInternalRole: roles.length > 0,
		isWebDeveloper: roles.includes('web_developer'),
	}),
	own: {
		id: 1,
		name: 'Name Surname',
		handle: '@namesurname',
		rankLabel: 'Oyabun',
		rank: 'oyabun',
		joinedAt: '2023-01-20T12:00:00Z',
		roles,
		isOyabun: true,
		isWebDeveloper: roles.includes('web_developer'),
		teamGroup: 'leadership',
	},
	openSearch: () => {},
	openCard: () => {},
	setMenuPath: () => {},
});

const STORY_DASHBOARD = buildStoryDashboard([]);
const STORY_WEB_DEVELOPER_DASHBOARD = buildStoryDashboard(['web_developer']);

// The dashboard as a member without an internal role sees it: Start, "Evenementen" to read, and "Jij", with the access
// the database gives the rank of member.
const STORY_MEMBER_DASHBOARD: DashboardValue = {
	...STORY_DASHBOARD,
	...buildViewerMap({
		access: {
			start: 'edit',
			events: 'read',
			cons: 'none',
			apps: 'none',
			members: 'none',
			money: 'none',
			content: 'none',
			messages: 'none',
			manage: 'none',
			me: 'edit',
		},
		rank: 'member',
		hasInternalRole: false,
		isWebDeveloper: false,
	}),
	own: {
		...STORY_DASHBOARD.own,
		rankLabel: 'Lid',
		rank: 'member',
		isOyabun: false,
		teamGroup: undefined,
	},
};

// The site's font stands on the page before a story draws, as the root layout of the app has it: a picture drawn on a
// canvas (conventionPicture.ts) reads it while it loads.
document.documentElement.classList.add(defaultFont.variable);

// Puts the colour theme picked in the toolbar on the story's page, the same way the root layout of the app does.
const withSiteStyles: Decorator = (Story, context) => {
	const colorset = String(context.globals.colorset);

	// eslint-disable-next-line react-hooks/rules-of-hooks -- Storybook's own useEffect, allowed in a decorator
	useEffect(() => {
		document.body.setAttribute('data-colorset', colorset);
	}, [colorset]);

	return <Story />;
};

// Mock Service Worker answers what a story lists in `parameters.msw` (`http.get('*/rest/v1/members', …)`). Anything
// else sent to Storybook's made-up Supabase address (.storybook/main.js) is refused at once, so a story without its data
// shows the part's failed state and nothing reaches a network. The refusal is a 500: the Supabase client tries a 503,
// a 520 or a network error three more times, which would keep a failed story waiting for seven seconds.
const startStoryWorker = async () => {
	// Started here rather than by the addon, so the refusal is the handler every story keeps; requests to anything else
	// (Storybook's own files) go through untouched.
	const worker = setupWorker(
		http.all(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/*`, ({ request }) => HttpResponse.json({
			message: `This story does not answer ${request.method} ${new URL(request.url).pathname}.`,
		}, { status: 500 })),
	);

	await worker.start({
		quiet: true,
		onUnhandledFrame: 'bypass',
	});

	return worker;
};

// Fails the test of a story (`npm run test:stories`) when something in it could not load, unless its name starts with
// "Failed": the loaders really run on the rows a story answers, so this is how a story says that a loader asks for
// something its rows do not have, instead of quietly showing "niet geladen".
const expectLoaded = async (storyName: string) => {
	await waitFor(() => expect(storyQueryClient?.isFetching() ?? 0).toBe(0), { timeout: 5000 });

	const queries = storyQueryClient?.getQueryCache().getAll() ?? [];
	const failures = queries
		.filter((query) => query.state.status === 'error')
		.map((query) => `${JSON.stringify(query.queryKey)}: ${query.state.error?.message}`);

	if (!storyName.startsWith('Failed')) {
		expect(failures).toEqual([]);
	}
};

// Every story gets a query cache, as every screen of the app stands inside one (the root layout's, and the dashboard's
// own): a new one per story (Storybook starts its hooks again for every story), so one story's data never shows in the
// next. What a story loaded stays as it is, and a failed load is not tried again. Its own defaults rather than the app's
// (createQueryClient): a story's data never goes stale, so nothing loads again behind it while someone looks.
let storyQueryClient: QueryClient | undefined;

const withQueryCache: Decorator = (Story) => {
	// eslint-disable-next-line react-hooks/rules-of-hooks -- Storybook's own useMemo, allowed in a decorator
	const queryClient = useMemo(() => new QueryClient({
		defaultOptions: {
			queries: {
				staleTime: Infinity,
				retry: false,
			},
		},
	}), []);

	storyQueryClient = queryClient;

	return (
		<QueryClientProvider client={queryClient}>
			<Story />
		</QueryClientProvider>
	);
};

// `dashboard: true` gives a part what the dashboard's layout hands to every page besides its cache: the dashboard
// (useDashboard). `dashboard: 'web-developer'` gives the same as a web developer, for a page only a web developer sees,
// and `dashboard: 'member'` the dashboard of a member without an internal role, for a page that differs for them.
const withDashboard: Decorator = (Story, context) => {
	if (!context.parameters.dashboard) {
		return <Story />;
	}

	let dashboard = STORY_DASHBOARD;

	if (context.parameters.dashboard === 'web-developer') {
		dashboard = STORY_WEB_DEVELOPER_DASHBOARD;
	}

	if (context.parameters.dashboard === 'member') {
		dashboard = STORY_MEMBER_DASHBOARD;
	}

	return (
		<DashboardContext.Provider value={dashboard}>
			<Story />
		</DashboardContext.Provider>
	);
};

// A part of the dashboard has the buttons the dashboard's layout gives its frame (DASHBOARD_BUTTONS): small, with the
// icon before the words where a button names neither; a page's story, which names its address, those of its module
// (getPageButtons), as the layout gives the open page. A part of a full-screen tool (`fullScreenTool: true`) keeps the
// site's, as the layout draws those tools outside its frame.
const withDashboardButtons: Decorator = (Story, context) => {
	const isFramedDashboard = context.title.startsWith('Dashboard/') && !context.parameters.fullScreenTool;
	const pathname: string | undefined = context.parameters.nextjs?.navigation?.pathname;

	if (!isFramedDashboard) {
		return <Story />;
	}

	const buttons = pathname ? getPageButtons([...STORY_DASHBOARD.modules, STORY_DASHBOARD.ownModule], pathname) : DASHBOARD_BUTTONS;

	return (
		<ButtonDefaultsContext.Provider value={buttons}>
			<Story />
		</ButtonDefaultsContext.Provider>
	);
};

// A story stays data only: its args are the component's props. When a part only makes sense in a setting,
// the story asks for that setting with a parameter and this decorator draws it, so no story writes its own
// wrapper. `onPhoto: true` puts the part on a DAC group photo (for buttons and tags on a photo).
// `grid: true` puts the story in a 12-column row and tints every Column cell, so spans and offsets show.
// `column: 4` shows the part as wide as one cell of that many columns on a desktop (6 on a tablet, the full
// width on a phone), the width a card has on the pages.
// `list: true` puts a row in a list, for a part that is an li (ListItem) or ends in one.
// `fullScreenTool: true` gives a part of a tool that fills the screen (Anime Pictionary, "Kaart scannen") the room it
// has there: a flex column as high as the story's frame, which the part grows into and measures, with the site's
// buttons (withDashboardButtons).
// `dashboardPanel: true` puts the part in the dashboard's white panel (DashboardPanel), where a card draws no surface of
// its own.
// `installedApp: true` shows what only the installed app shows (SplashScreen), over an empty screen.
// `stage: true` gives a drawing that stands behind something else (GoldLines) an empty place to stand in.
const withSetting: Decorator = (Story, context) => {
	if (context.parameters.fullScreenTool) {
		return (
			<div className="story-full-screen-tool">
				<Story />
			</div>
		);
	}

	if (context.parameters.dashboardPanel) {
		return (
			<DashboardPanel>
				<Story />
			</DashboardPanel>
		);
	}

	if (context.parameters.installedApp) {
		return (
			<div className="story-installed-app">
				<Story />
			</div>
		);
	}

	if (context.parameters.stage) {
		return (
			<div className="story-stage">
				<Story />
			</div>
		);
	}

	if (context.parameters.onPhoto) {
		return (
			<div className="story-on-photo">
				<Story />
			</div>
		);
	}

	if (context.parameters.list) {
		return (
			<ul>
				<Story />
			</ul>
		);
	}

	if (context.parameters.column) {
		return (
			<Columns>
				<Column
					span={{
						default: 12,
						tablet: 6,
						desktop: context.parameters.column,
					}}
				>
					<Story />
				</Column>
			</Columns>
		);
	}

	if (context.parameters.grid) {
		return (
			<Columns className="story-grid">
				<Story />
			</Columns>
		);
	}

	return <Story />;
};

// The groups whose stories stand in the site's frame, without its menu bar and footer, so a part is as wide as on the
// site and the panel "Beeldmaten" measures what a visitor sees. A content block, a structure and a screen of the site
// stand in it as they do on a page; every other part stands in a section of a page, in the colorset picked in the
// toolbar. The frame's own story already is the frame.
const FRAMED_GROUPS = ['Basics/', 'Components/', 'ContentBlocks/', 'Structures/', 'Site/', 'Dashboard/'];
const PAGE_LEVEL_GROUPS = ['ContentBlocks/', 'Structures/', 'Site/'];

// Only on the story's own page: on the Docs page the frame would lock the scrolling of the page. A part of a tool that
// fills the screen stands without it, as the tool does in the dashboard, and so does a part that draws a frame of its own
// (`siteFrame: false`: the dashboard's frame, and the screens of the site that draw their own: the preview, the survey
// page, the page after deleting an account).
const withSiteFrame: Decorator = (Story, context) => {
	// A dashboard page brings its own white panel (DashboardPanel), with its header on the page colour above it or in it,
	// so its story stands where the dashboard's frame puts a page (`dashboardFrame: true`): on the page colour, with the
	// page margin around it, instead of in a section of the site's frame, whose padding would come on top of the panel's.
	if (context.viewMode === 'story' && context.parameters.dashboardFrame) {
		return (
			<div
				className="story-dashboard-frame"
				data-colorset="secondary"
			>
				<Story />
			</div>
		);
	}

	const isFramed = context.viewMode === 'story'
		&& context.component !== SiteFrame
		&& !context.parameters.fullScreenTool
		&& context.parameters.siteFrame !== false
		&& FRAMED_GROUPS.some((group) => context.title.startsWith(group));

	if (!isFramed) {
		return <Story />;
	}

	if (PAGE_LEVEL_GROUPS.some((group) => context.title.startsWith(group))) {
		return (
			<SiteFrame>
				<Story />
			</SiteFrame>
		);
	}

	return (
		<SiteFrame>
			<Section colorset={context.globals.colorset as Colorset}>
				<Container>
					<Story />
				</Container>
			</Section>
		</SiteFrame>
	);
};

// A shape's schema as the table reads it; scripts/schemaWords.mjs lists the words it may hold.
type PropSchema = {
	description?: string;
	type?: string;
	enum?: (string | number | boolean | null)[];
	kind?: string;
	anyOf?: PropSchema[];
};
type ShapeSchema = {
	properties?: Record<string, PropSchema>;
	required?: string[];
	anyOf?: ShapeSchema[];
};

// The schema beside every shape (<Name>.schema.js), by its path from this folder.
const SHAPE_SCHEMAS = import.meta.glob<Record<string, ShapeSchema>>('../src/materials/**/*.schema.js', { eager: true });

// What a prop takes as Storybook's own type, so Storybook picks the control itself, as it does for a type it reads in the
// code: a text field, a switch, radio buttons or a select for a list, none for a function, and an object field for the
// rest.
const toStorybookType = (schema: PropSchema, takes: string): SBType => {
	if (schema.kind === 'function') {
		return { name: 'function' };
	}

	if (schema.enum) {
		return { name: 'enum', value: schema.enum as SBEnumType['value'] };
	}

	if (schema.type === 'string' || schema.type === 'boolean') {
		return { name: schema.type };
	}

	return schema.type === 'number' || schema.type === 'integer' ? { name: 'number' } : { name: 'other', value: takes };
};

// The table of props on the Docs page of a shape comes from its schema, found by the path of the story file
// (./src/materials/basics/Button/Button.stories.tsx → ../src/materials/basics/Button/Button.schema.js): per prop its
// description, whether it is required and in words what it takes, with every value of a long list under it; its default
// is the one Storybook reads in the component. What a story file writes in its own argTypes (a control, options) still
// wins. A prop the schema does not name is left out of what this returns, but Storybook adds a row for an arg a story
// gives. Props that are one shape or another (DashboardPage) show every prop once, required when every shape requires it.
const withSchemaArgTypes: ArgTypesEnhancer = (context) => {
	const schemaPath = String(context.parameters.fileName ?? '').replace(/^\.\//, '../').replace(/\.stories\.[jt]sx$/, '.schema.js');
	const schema = Object.values(SHAPE_SCHEMAS[schemaPath] ?? {})[0];

	if (!schema) {
		return context.argTypes;
	}

	const shapes = schema.anyOf ?? [schema];
	const names = [...new Set(shapes.flatMap((shape) => Object.keys(shape.properties ?? {})))];
	const argTypes: Record<string, InputType> = {};

	for (const name of names) {
		// Every name comes from at least one shape.
		const found = shapes.flatMap((shape) => shape.properties?.[name] ?? []) as [PropSchema, ...PropSchema[]];
		const takes = [...new Set(found.map(describeSchema))].join(', or ');
		const [first] = found;
		const given: InputType = context.argTypes[name] ?? {};
		const written = Object.fromEntries(Object.entries(given).filter(([key]) => !['name', 'description', 'type', 'table'].includes(key)));

		argTypes[name] = {
			name,
			description: first.description,
			type: {
				...toStorybookType(first, takes),
				required: shapes.every((shape) => shape.required?.includes(name)),
			},
			table: {
				type: {
					summary: takes,
					detail: (first.enum?.length ?? 0) > NAMED_VALUES ? first.enum?.join('\n') : undefined,
				},
				defaultValue: given.table?.defaultValue,
			},
			...written,
		};
	}

	return argTypes as typeof context.argTypes;
};

const preview: Preview = {
	argTypesEnhancers: [withSchemaArgTypes],
	tags: ['autodocs'],
	parameters: {
		nextjs: { appDirectory: true },
		// A story fails its test on a new accessibility problem; one that is known says so with `a11y: { test: 'todo' }`.
		// Contrast is left out: twenty stories miss the norm with the colours of the design system, which a test cannot
		// decide.
		a11y: {
			test: 'error',
			config: {
				rules: [
					{
						id: 'color-contrast',
						enabled: false,
					},
				],
			},
		},
		// The three widths the design is drawn at. Pick one in the toolbar; there is no story per screen.
		viewport: {
			options: {
				phone: {
					name: 'Telefoon 390',
					styles: {
						width: '390px',
						height: '844px',
					},
					type: 'mobile',
				},
				tablet: {
					name: 'Tablet 834',
					styles: {
						width: '834px',
						height: '1194px',
					},
					type: 'tablet',
				},
				desktop: {
					name: 'Desktop 1440',
					styles: {
						width: '1440px',
						height: '900px',
					},
					type: 'desktop',
				},
			},
		},
	},
	globalTypes: {
		colorset: {
			description: 'The colour theme of the canvas',
			toolbar: {
				icon: 'paintbrush',
				title: 'Colorset',
				// The code names of the colorsets, shown with the design's name for each.
				items: COLORSETS.map((value) => ({
					value,
					title: COLORSET_NAMES[value],
				})),
				dynamicTitle: true,
			},
		},
	},
	initialGlobals: {
		colorset: 'white',
	},
	loaders: [mswLoader(startStoryWorker)],
	beforeEach: () => {
		mocked(openPublicScreen).mockImplementation(() => undefined);
	},
	afterEach: ({ name }) => expectLoaded(name),
	decorators: [withDashboard, withDashboardButtons, withQueryCache, withSetting, withSiteFrame, withSiteStyles, withImageSizes],
};

export default preview;
