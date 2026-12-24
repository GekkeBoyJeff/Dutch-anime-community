import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { formatEuros } from '@/lib/formatEuros';

import NumberTile from './NumberTile';

const meta: Meta<typeof NumberTile> = {
	title: 'Dashboard/NumberTile',
	component: NumberTile,
	parameters: {
		column: 3,
	},
};

export default meta;

type Story = StoryObj<typeof NumberTile>;

export const Default: Story = {
	args: {
		label: 'Leden',
		value: 4512,
		change: {
			value: '+86 deze maand',
			tone: 'good',
		},
	},
};

export const WithContext: Story = {
	args: {
		label: 'Kosten',
		value: 132000,
		format: formatEuros,
		context: '7 kosten, 2 declaraties open',
	},
};

export const WithoutLabel: Story = {
	args: {
		value: 'nog 6:55',
		context: 'open tot 18:00',
		progress: {
			value: 2,
			max: 8,
			ariaLabel: 'Hoe ver de dag is',
		},
	},
};
