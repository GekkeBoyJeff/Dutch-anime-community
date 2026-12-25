import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { DEALT_CON, OPEN_CON } from '@/modules/events/eventsStoryData';

import BlockPanel from './BlockPanel';

const FIXED_CON = {
	...OPEN_CON,
	phase: 'fixed' as const,
};

const meta: Meta<typeof BlockPanel> = {
	title: 'Dashboard/Events/BlockPanel',
	component: BlockPanel,
	parameters: {
		column: 4,
		docs: {
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
	args: {
		edition: FIXED_CON,
		day: FIXED_CON.days[1],
		block: FIXED_CON.days[1]?.blocks[1],
		way: 'plan',
		chosenIds: ['11'],
		isPending: false,
		onChosenIdsChange: fn(),
		onConfirm: fn(),
		onClose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof BlockPanel>;

export const Default: Story = {};

export const Dealing: Story = {
	args: {
		edition: DEALT_CON,
		day: DEALT_CON.days[0],
		block: DEALT_CON.days[0]?.blocks[2],
		chosenIds: ['13', '14'],
		onRemove: fn(),
	},
};

export const Asking: Story = {
	args: {
		way: 'ask',
		chosenIds: ['11'],
		onWayChange: fn(),
	},
};
