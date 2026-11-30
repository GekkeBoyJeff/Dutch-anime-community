import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Pill from './Pill';

const meta: Meta<typeof Pill> = {
	title: 'Basics/Pill',
	component: Pill,
	parameters: {
		docs: {
			description: {
				component:
					'A filter pill, one of a row of choices above a list such as the agenda. The chosen one (`active`) fills in; a count is written after the text.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof Pill>;

export const Default: Story = {
	args: {
		value: 'Meetups',
	},
};
