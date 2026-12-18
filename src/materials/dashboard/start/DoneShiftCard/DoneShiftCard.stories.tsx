// Storybook stories for DoneShiftCard: the last day of a con, with the viewer's own things to take home (Default); a day
// with another one after it and something to take home for the night (Night); and the same day with nothing to take
// (Nothing). Ticking something saves it.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { CON_TODAY, DONE_DAY, NIGHT_CON, TWO_DAY_CON } from '@/materials/dashboard/start/ConDay/ConDay.stories';

import DoneShiftCard from './DoneShiftCard';

const meta: Meta<typeof DoneShiftCard> = {
	title: 'Dashboard/Start/DoneShiftCard',
	component: DoneShiftCard,
	parameters: {
		layout: 'padded',
		dashboard: true,
		column: 5,
		docs: {
			description: {
				component: 'The viewer\'s shift on a con day once it is over: its times, who stood with them, and what goes home with them.',
			},
		},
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
