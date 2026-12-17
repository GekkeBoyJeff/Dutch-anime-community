import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Pill from './Pill';

const meta: Meta<typeof Pill> = {
	title: 'Basics/Pill',
	component: Pill,
	parameters: {
		docs: {
			description: {
				component:
					'A filter pill above a list: one of a row of choices such as the kinds of event above the agenda, the button that opens a filter or the archive, or a chosen filter that takes itself off. The chosen one (`active`) fills in; an icon can stand before or after the text (`iconPosition`), and a count after it, after a dot or apart in a smaller grey (`isCountApart`).',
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

