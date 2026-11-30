import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import DateLine from './DateLine';

const meta: Meta<typeof DateLine> = {
	title: 'Basics/DateLine',
	component: DateLine,
	parameters: {
		docs: {
			description: {
				component: 'When something happens, written out like in a programme: the date, then the day of the week in a lighter tone.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof DateLine>;

export const Default: Story = {
	args: {
		date: '21 november',
		day: 'zaterdag',
	},
};
