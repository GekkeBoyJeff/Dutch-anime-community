// Storybook stories for AnswerBars: the answers to one survey question as bars against 100%.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import AnswerBars from './AnswerBars';

const meta: Meta<typeof AnswerBars> = {
	title: 'Dashboard/AnswerBars',
	component: AnswerBars,
	parameters: {
		layout: 'padded',
		column: 7,
		docs: {
			description: {
				component: 'The answers to one survey question as bars against 100%, with the percentage at the end.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof AnswerBars>;

export const Default: Story = {
	args: {
		total: 612,
		items: [
			{
				label: 'Spelletjesmiddag',
				count: 233,
			},
			{
				label: 'Samen naar de bios',
				count: 147,
			},
			{
				label: 'Karaoke',
				count: 104,
			},
			{
				label: 'Cosplay-fotoshoot',
				count: 86,
			},
			{
				label: 'Picknick',
				count: 42,
			},
		],
	},
};
