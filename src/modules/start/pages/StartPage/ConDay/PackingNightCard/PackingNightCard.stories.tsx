import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { TODAY_DAY, TWO_DAY_CON } from '@/modules/events/eventsStoryData';

import PackingNightCard from './PackingNightCard';

const meta: Meta<typeof PackingNightCard> = {
	title: 'Dashboard/Start/PackingNightCard',
	component: PackingNightCard,
	parameters: {
		dashboard: true,
		column: 7,
	},
	args: {
		edition: TWO_DAY_CON,
		day: TODAY_DAY,
		nextDay: TWO_DAY_CON.days[1],
	},
};

export default meta;

type Story = StoryObj<typeof PackingNightCard>;

export const Default: Story = {};

export const Arranged: Story = {
	args: {
		edition: {
			...TWO_DAY_CON,
			packingNights: [
				{
					item_id: 51,
					day_id: TODAY_DAY.id,
					staff_id: 12,
				},
			],
		},
		day: {
			...TODAY_DAY,
			nightArrangedAt: new Date(),
		},
	},
};
