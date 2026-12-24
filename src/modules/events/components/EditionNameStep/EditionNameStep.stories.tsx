import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { EDITION, EDITION_START } from '@/modules/events/eventsStoryData';

import EditionNameStep from './EditionNameStep';

const meta: Meta<typeof EditionNameStep> = {
	title: 'Dashboard/Events/EditionNameStep',
	component: EditionNameStep,
	args: {
		form: EDITION,
		start: EDITION_START,
		onFormChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof EditionNameStep>;

export const Default: Story = {};

export const OneOff: Story = {
	args: {
		start: {},
	},
};
