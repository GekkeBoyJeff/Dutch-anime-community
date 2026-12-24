import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import RoundClock from './RoundClock';

const meta: Meta<typeof RoundClock> = {
	title: 'Dashboard/Pictionary/RoundClock',
	component: RoundClock,
	parameters: {
		fullScreenTool: true,
		column: 6,
	},
	args: {
		clock: {
			seconds: 72,
			left: 0.8,
			isEnding: false,
		},
	},
};

export default meta;

type Story = StoryObj<typeof RoundClock>;

export const Default: Story = {};

export const NoLimit: Story = {
	args: {
		clock: {
			seconds: 125,
			isEnding: false,
		},
	},
};
