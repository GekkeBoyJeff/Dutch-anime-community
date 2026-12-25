import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { EMPTY_EVENT_DRAFT } from '@/modules/events/data/eventDraft';

import EventGoodToKnowFields from './EventGoodToKnowFields';

const meta: Meta<typeof EventGoodToKnowFields> = {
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

type Story = StoryObj<typeof EventGoodToKnowFields>;

export const Default: Story = {};

export const OtherAge: Story = {
	args: {
		value: {
			...EMPTY_EVENT_DRAFT,
			minimumAge: 30,
			isOtherAge: true,
		},
	},
};
