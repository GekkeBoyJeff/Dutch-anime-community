import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Pill from './Pill';

const meta: Meta<typeof Pill> = {
	title: 'Basics/Pill',
	component: Pill,
	parameters: {
		docs: {
			description: {
				component:
					'A filter pill, one of a row of choices above a list such as the agenda or the views above the forms. The chosen one (`active`) fills in; an icon can stand before the text, and a count after it, after a dot or apart in a smaller grey (`isCountApart`).',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof Pill>;

export const Default: Story = {
	args: {
		value: 'Meetups',
		count: 4,
	},
};

