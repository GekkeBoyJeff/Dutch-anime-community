import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import Select from './Select';

const meta: Meta<typeof Select> = {
	title: 'Forms/Select',
	component: Select,
	args: {
		onValueChange: fn(),
		ariaLabel: 'Onderwerp',
		placeholder: 'Kies een onderwerp',
		value: null,
		items: [
			{
				value: 'contact',
				label: 'Een vraag',
			},
			{
				value: 'press',
				label: 'Pers en media',
			},
			{
				value: 'partners',
				label: 'Samenwerken',
			},
			{
				value: 'cons',
				label: 'Voor cons',
				disabled: true,
			},
		],
	},
};

export default meta;

type Story = StoryObj<typeof Select>;

export const Default: Story = {};

export const Small: Story = {
	args: {
		size: 'small',
		ariaLabel: 'Als het vol is',
		placeholder: undefined,
		value: 'waitlist',
		items: [
			{
				value: 'waitlist',
				label: 'Wachtlijst',
			},
			{
				value: 'closed',
				label: 'Aanmelden dicht',
			},
		],
	},
};

export const Chip: Story = {
	args: {
		variant: 'chip',
		ariaLabel: 'Welke mailbox',
		placeholder: undefined,
		value: 'all',
		items: [
			{
				value: 'all',
				label: 'Alle mailboxen',
				icon: 'at-sign',
			},
			{
				value: 'info',
				label: 'info@dutchanimecommunity.nl',
				icon: 'at-sign',
			},
		],
	},
};
