import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import Combobox from './Combobox';

const meta: Meta<typeof Combobox> = {
	title: 'Forms/Combobox',
	component: Combobox,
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
