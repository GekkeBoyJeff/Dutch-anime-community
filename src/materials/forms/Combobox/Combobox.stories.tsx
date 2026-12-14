// Storybook stories for Combobox: the twelve provinces, nothing chosen yet. Typing in the field narrows the list.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import Combobox from './Combobox';

const meta: Meta<typeof Combobox> = {
	title: 'Forms/Combobox',
	component: Combobox,
	parameters: {
		docs: {
			description: {
				component: 'A field for choosing one option from a long list: typing narrows the list under it to the options whose label holds what was typed. A short list is a Select.',
			},
		},
	},
	args: {
		ariaLabel: 'Waar woon je?',
		placeholder: 'Zoek je provincie',
		value: null,
		onValueChange: fn(),
		items: [
			'Drenthe',
			'Flevoland',
			'Friesland',
			'Gelderland',
			'Groningen',
			'Limburg',
			'Noord-Brabant',
			'Noord-Holland',
			'Overijssel',
			'Utrecht',
			'Zeeland',
			'Zuid-Holland',
		].map((province) => ({
			value: province.toLowerCase(),
			label: province,
		})),
	},
};

export default meta;

type Story = StoryObj<typeof Combobox>;

export const Default: Story = {};
