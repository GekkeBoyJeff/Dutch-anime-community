import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { EDITION_DAYS } from '@/modules/events/eventsStoryData';

import EditionDaysStep from './EditionDaysStep';

const meta: Meta<typeof EditionDaysStep> = {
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

type Story = StoryObj<typeof EditionDaysStep>;

export const Default: Story = {};

export const Empty: Story = {
	args: {
		items: [],
	},
};
