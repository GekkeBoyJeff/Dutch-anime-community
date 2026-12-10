// Storybook stories for MemberSearch: a search that found three members, one of them chosen and one already taken.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import MemberSearch from './MemberSearch';

const meta: Meta<typeof MemberSearch> = {
	title: 'Dashboard/MemberSearch',
	component: MemberSearch,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'A search for one member with the members it found as choices under it; "Niemand gevonden." or an error with a retry when the search found nobody or failed.',
			},
		},
	},
	argTypes: {
		status: {
			control: 'inline-radio',
			options: [undefined, 'none', 'failed'],
		},
	},
	args: {
		onQueryChange: fn(),
		onValueChange: fn(),
		onRetry: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof MemberSearch>;

export const Default: Story = {
	args: {
		label: 'Wie',
		placeholder: 'Zoek op naam',
		query: 'sa',
		value: '12',
		items: [
			{
				value: '12',
				label: 'Sanne de Vries',
				description: 'Yakuza',
			},
			{
				value: '31',
				label: 'Sam Jansen',
				description: 'Staat al in de staff',
				disabled: true,
			},
			{
				value: '47',
				label: 'Saskia Bakker',
				description: 'Trial yakuza',
			},
		],
	},
};
