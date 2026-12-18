// Storybook stories for Quote: why a staff member asks to be taken out of the roster, in their own words (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Quote from './Quote';

const meta: Meta<typeof Quote> = {
	title: 'Dashboard/Quote',
	component: Quote,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'Someone’s own words between quotation marks, such as why a staff member asks to be taken out of the roster.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof Quote>;

export const Default: Story = {
	args: {
		text: 'Mijn trein naar huis gaat om 15:30.',
	},
};
