import { fn } from 'storybook/test';

import { EMPTY_EVENT_DRAFT } from '@/modules/events/data/eventDraft';

import EventGoodToKnowFields from './EventGoodToKnowFields';

const meta = {
	title: 'Dashboard/Events/EventGoodToKnowFields',
	component: EventGoodToKnowFields,
	parameters: {
		column: 5,
	},
	args: {
		value: {
			...EMPTY_EVENT_DRAFT,
			bringAlong: 'Een spel dat je graag speelt',
		},
		onChange: fn(),
	},
};

export default meta;

export const Default = {};

export const OtherAge = {
	args: {
		value: {
			...EMPTY_EVENT_DRAFT,
			minimumAge: 30,
			isOtherAge: true,
		},
	},
};
