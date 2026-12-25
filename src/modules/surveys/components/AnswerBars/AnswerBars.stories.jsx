import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import AnswerBars from './AnswerBars';

const meta: Meta<typeof AnswerBars> = {
	title: 'Dashboard/AnswerBars',
	component: AnswerBars,
	parameters: {
		column: 7,
	},
};

export default meta;

type Story = StoryObj<typeof AnswerBars>;

export const Default: Story = {
	args: {
		total: 200,
		items: [
			{
				label: 'Ja',
				count: 128,
			},
			{
				label: 'Misschien',
				count: 52,
			},
			{
				label: 'Nee',
				count: 20,
				note: {
					value: 'Waarom niet? · 14',
					icon: 'branch',
				},
				action: {
					value: 'Alleen Nee',
					icon: 'filter',
					variant: 'tertiary',
					size: 'compact',
					onClick: fn(),
				},
			},
		],
	},
};

export const Small: Story = {
	parameters: {
		column: 4,
	},
	args: {
		total: 214,
		size: 'small',
		items: [
			{
				label: 'Anoniem',
				count: 131,
			},
			{
				label: 'Discord-naam',
				count: 64,
			},
			{
				label: 'Ingelogd',
				count: 19,
			},
		],
	},
};
