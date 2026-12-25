import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import Autocomplete from './Autocomplete';

const meta: Meta<typeof Autocomplete> = {
	title: 'Forms/Autocomplete',
	component: Autocomplete,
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
