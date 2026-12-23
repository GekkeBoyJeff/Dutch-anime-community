// Storybook stories for Autocomplete: an anime with what was found for it. Typing in the field opens the list.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import Autocomplete from './Autocomplete';

const meta: Meta<typeof Autocomplete> = {
	title: 'Forms/Autocomplete',
	component: Autocomplete,
	parameters: {
		docs: {
			description: {
				component: 'A text field that suggests while you type, where what you type counts as well. Where only a choice from the list counts, use Combobox. Put it in a Field, whose label names it.',
			},
		},
	},
	args: {
		value: 'Frieren',
		placeholder: 'Zoek een anime',
		onValueChange: fn(),
		items: [
			{
				value: 'Frieren: Beyond Journey’s End',
				description: 'Sousou no Frieren · serie · 2023',
			},
			{
				value: 'Frieren: Beyond Journey’s End Season 2',
				description: 'Sousou no Frieren 2nd Season · serie · 2026',
			},
		],
	},
};

export default meta;

type Story = StoryObj<typeof Autocomplete>;

export const Default: Story = {};
