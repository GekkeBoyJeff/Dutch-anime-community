import '@/design-system/globalStyles';
import '@/materials/dashboard/dashboardStyles';

import type { Decorator, Preview } from '@storybook/nextjs-vite';
import { useEffect } from 'storybook/preview-api';

import { defaultFont } from '@/design-system/fonts';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import { COLORSETS, type Colorset } from '@/materials/basics/Section/Section';

import './docs.css';

// What the design calls each colorset; the code keeps its own names.
const COLORSET_NAMES: Record<Colorset, string> = {
	white: 'White',
	light: 'Paper',
	secondary: 'Cream',
	primary: 'Butter',
	dark: 'Plum',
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
// width on a phone), the width a card has on the pages.
const withSetting: Decorator = (Story, context) => {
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
		options: {
			storySort: {
				order: ['Basics', 'Components', 'Forms', 'ContentBlocks', 'Structures'],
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
	decorators: [withSetting, withSiteStyles],
};

export default preview;
