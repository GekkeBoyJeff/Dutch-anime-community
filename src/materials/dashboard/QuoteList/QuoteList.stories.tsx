// Storybook stories for QuoteList: three answers to an open question of a survey (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import QuoteList from './QuoteList';

const meta: Meta<typeof QuoteList> = {
	title: 'Dashboard/QuoteList',
	component: QuoteList,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'Quotes one under the other, kept apart by a line, the first flush with what is above it.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof QuoteList>;

export const Default: Story = {
	args: {
		items: [
			'Meer spelletjes op de stand, en een plek om even te zitten.',
			'Een meetup in het zuiden zou leuk zijn.',
			'Niks, het was top.',
		],
	},
};
