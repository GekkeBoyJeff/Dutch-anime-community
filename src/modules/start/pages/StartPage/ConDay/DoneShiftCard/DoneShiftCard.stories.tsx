import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { CON_TODAY, DONE_DAY, NIGHT_CON, TWO_DAY_CON } from '@/modules/events/eventsStoryData';

import DoneShiftCard from './DoneShiftCard';

const meta: Meta<typeof DoneShiftCard> = {
	title: 'Dashboard/Start/DoneShiftCard',
	component: DoneShiftCard,
	parameters: {
		dashboard: true,
		column: 5,
	},
	args: {
		edition: CON_TODAY,
		today: DONE_DAY,
		hasNextDay: false,
	},
};

export default meta;

type Story = StoryObj<typeof DoneShiftCard>;

export const Default: Story = {};

export const Night: Story = {
	args: {
		edition: NIGHT_CON,
		hasNextDay: true,
	},
};

export const Nothing: Story = {
	args: {
		edition: TWO_DAY_CON,
		hasNextDay: true,
	},
};
