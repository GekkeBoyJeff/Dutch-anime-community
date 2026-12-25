import { fn } from 'storybook/test';

import { EDITION, EDITION_START } from '@/modules/events/eventsStoryData';

import EditionNameStep from './EditionNameStep';

const meta = {
	title: 'Dashboard/Events/EditionNameStep',
	component: EditionNameStep,
	args: {
		form: EDITION,
		start: EDITION_START,
		onFormChange: fn(),
	},
};

export default meta;

export const Default = {};

export const OneOff = {
	args: {
		start: {},
	},
};
