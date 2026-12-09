import '@/design-system/globalStyles';
import '@/materials/dashboard/dashboardStyles';

import type { Decorator, Preview } from '@storybook/nextjs-vite';
import { useEffect } from 'storybook/preview-api';

import { defaultFont } from '@/design-system/fonts';
import { DashboardContext } from '@/hooks/useDashboard';
import type { DashboardValue } from '@/hooks/useDashboard';
import { buildViewerMap } from '@/lib/dashboardModules';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Section, { COLORSETS, type Colorset } from '@/materials/basics/Section/Section';
import SiteFrame from '@/materials/structures/SiteFrame/SiteFrame';

import './docs.css';
import { withImageSizes } from './withImageSizes';

// What the design calls each colorset; the code keeps its own names.
const COLORSET_NAMES: Record<Colorset, string> = {
	white: 'White',
	light: 'Paper',
	secondary: 'Cream',
	primary: 'Butter',
	dark: 'Plum',
};

// The dashboard a part reads from the layout, as a member with edit access to every module and a mailbox of their own
// sees it.
const STORY_DASHBOARD: DashboardValue = {
	...buildViewerMap({
		access: {
			start: 'edit',
			events: 'edit',
			apps: 'edit',
			members: 'edit',
			money: 'edit',
			content: 'edit',
			messages: 'edit',
			manage: 'edit',
			me: 'edit',
		},
		rank: 'oyabun',
		canUseMail: true,
		isWebDeveloper: false,
	}),
	own: {
		id: 1,
		name: 'Name Surname',
		handle: '@namesurname',
		rankLabel: 'Oyabun',
		rank: 'oyabun',
		roles: [],
	},
	openSearch: () => {},
	setMenuPath: () => {},
};

// Puts the site's font and the colour theme picked in the toolbar on the story's page, the same way
// the root layout of the app does.
const withSiteStyles: Decorator = (Story, context) => {
	const colorset = String(context.globals.colorset);

	// eslint-disable-next-line react-hooks/rules-of-hooks -- Storybook's own useEffect, allowed in a decorator
	useEffect(() => {
		document.documentElement.classList.add(defaultFont.variable);
		document.body.setAttribute('data-colorset', colorset);
	}, [colorset]);

	return <Story />;
};

// A story stays data only: its args are the component's props. When a part only makes sense in a setting,
// the story asks for that setting with a parameter and this decorator draws it, so no story writes its own
// wrapper. `onPhoto: true` puts the part on a DAC group photo (for buttons and tags on a photo).
// `grid: true` puts the story in a 12-column row and tints every Column cell, so spans and offsets show.
// `column: 4` shows the part as wide as one cell of that many columns on a desktop (6 on a tablet, the full
// width on a phone), the width a card has on the pages. `dashboard: true` gives the part the dashboard the layout
// hands to every dashboard page (useDashboard).
const withSetting: Decorator = (Story, context) => {
	if (context.parameters.dashboard) {
		return (
			<DashboardContext.Provider value={STORY_DASHBOARD}>
				<Story />
			</DashboardContext.Provider>
		);
	}

	if (context.parameters.onPhoto) {
		return (
			<div className="story-on-photo">
				<Story />
			</div>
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
// site and the panel "Beeldmaten" measures what a visitor sees. A content block and a structure stand in it as they do
// on a page; every other part stands in a section of a page, in the colorset picked in the toolbar. The frame's own
// story already is the frame.
const FRAMED_GROUPS = ['Basics/', 'Components/', 'ContentBlocks/', 'Structures/', 'Dashboard/'];
const PAGE_LEVEL_GROUPS = ['ContentBlocks/', 'Structures/'];

// Only on the story's own page: on the Docs page the frame would lock the scrolling of the page.
const withSiteFrame: Decorator = (Story, context) => {
	const isFramed = context.viewMode === 'story'
		&& context.component !== SiteFrame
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

const preview: Preview = {
	tags: ['autodocs'],
	parameters: {
		nextjs: { appDirectory: true },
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
				// The code names of the colorsets, shown with the design's name for each (DS1-Foundations).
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
	decorators: [withSetting, withSiteFrame, withSiteStyles, withImageSizes],
};

export default preview;
