import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import HintCount from './HintCount';

const meta: Meta<typeof HintCount> = {
	title: 'Dashboard/Pictionary/HintCount',
	component: HintCount,
	argTypes: {
		value: {
			control: {
				type: 'range',
				min: 0,
				max: 3,
			},
		},
	},
	args: {
		value: 1,
	},
};

export default meta;

type Story = StoryObj<typeof HintCount>;

export const Default: Story = {};
