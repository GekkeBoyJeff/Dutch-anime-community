import { fn } from 'storybook/test';

import { EDITION_DAYS } from '@/modules/events/eventsStoryData';

import EditionDaysStep from './EditionDaysStep';

const meta = {
	title: 'Dashboard/Events/EditionDaysStep',
	component: EditionDaysStep,
	args: {
		items: EDITION_DAYS,
		blockMinutes: 120,
		latestName: 'Zomer 2027',
		onPick: fn(),
		onItemChange: fn(),
		onRemove: fn(),
	},
};

export default meta;

export const Default = {};

export const Empty = {
	args: {
		items: [],
	},
};
