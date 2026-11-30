import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Select from './Select';

const meta: Meta<typeof Select> = {
	title: 'Forms/Select',
	component: Select,
	parameters: {
		docs: {
			description: {
				component:
					'A dropdown for choosing one option, with the look of a text field: a styled list by default, or the browser’s own select with `isNative`.',
			},
		},
	},
	args: {
		ariaLabel: 'Onderwerp',
		placeholder: 'Kies een onderwerp',
		options: [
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
		defaultValue: 'waitlist',
		options: [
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
