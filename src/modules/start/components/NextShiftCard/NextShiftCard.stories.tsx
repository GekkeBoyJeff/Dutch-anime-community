import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { CON_TODAY, OWN_SHIFT } from '@/modules/events/eventsStoryData';

import NextShiftCard from './NextShiftCard';

const meta: Meta<typeof NextShiftCard> = {
	title: 'Dashboard/Start/NextShiftCard',
	component: NextShiftCard,
	args: {
		upcoming: {
			edition: CON_TODAY,
			shift: OWN_SHIFT,
		},
		now: new Date(),
	},
};

export default meta;

type Story = StoryObj<typeof NextShiftCard>;

export const Default: Story = {};

export const AtConvention: Story = {
	args: {
		upcoming: {
			edition: {
				...CON_TODAY,
				settings: {
					...CON_TODAY.settings,
					convention_id: 1,
				},
			},
			shift: OWN_SHIFT,
		},
	},
};
