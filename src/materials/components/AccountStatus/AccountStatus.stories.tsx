import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import AccountStatus from './AccountStatus';

const meta: Meta<typeof AccountStatus> = {
	title: 'Components/AccountStatus',
	component: AccountStatus,
	parameters: {
		docs: {
			description: {
				component:
					'Where a member stands in the Discord server: the status, what it means, the yellow and red warnings that count now, and where to ask a question or appeal.',
			},
		},
	},
	args: {
		tone: 'good',
		status: 'Alles in orde',
		title: 'Er telt geen warn mee',
		text: 'Oude warns blijven zichtbaar, maar tellen niet meer mee.',
		items: [
			{
				tone: 'yellow',
				label: 'Geel',
				count: 0,
				text: '0 van 2 · twee gele worden één rode',
			},
			{
				tone: 'red',
				label: 'Rood',
				count: 0,
				text: '0 van 2 · twee rode betekenen een ban',
			},
		],
		appeal: {
			question: 'Vragen of bezwaar?',
			value: 'Open een ticket op Discord',
			url: 'https://discord.com',
		},
	},
};

export default meta;

type Story = StoryObj<typeof AccountStatus>;

export const Default: Story = {};

export const YellowWarning: Story = {
	args: {
		tone: 'yellow',
		status: '1 gele warn',
		title: 'Er telt 1 gele warn mee',
		text: 'Een gele warn telt een jaar mee.',
		items: [
			{
				tone: 'yellow',
				label: 'Geel',
				count: 1,
				text: '1 van 2 · twee gele worden één rode',
			},
			{
				tone: 'red',
				label: 'Rood',
				count: 0,
				text: '0 van 2 · twee rode betekenen een ban',
			},
		],
		note: 'Nog één gele en de twee worden een rode.',
	},
};

export const Banned: Story = {
	args: {
		tone: 'red',
		status: 'Gebanned',
		title: 'Je bent gebanned',
		text: 'Gebanned van de Discord-server.',
		items: [],
	},
};
