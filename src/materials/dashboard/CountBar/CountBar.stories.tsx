// Storybook stories for CountBar: the spots taken of an event, as a count and a bar.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import CountBar from './CountBar';

const meta: Meta<typeof CountBar> = {
	title: 'Dashboard/CountBar',
	component: CountBar,
	parameters: {
		layout: 'padded',
		column: 4,
		docs: {
			description: {
				component: 'A count out of a total with a bar under it: how many spots of an event are taken, how many blocks of a con have enough people, how much is packed.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof CountBar>;

export const Default: Story = {
	args: {
		label: 'Plekken bezet',
		value: 9,
		max: 12,
		ariaLabel: '9 van 12 plekken bezet',
	},
};
