// Storybook stories for Quote: someone's own words.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Quote from './Quote';

const meta: Meta<typeof Quote> = {
	title: 'Dashboard/Quote',
	component: Quote,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'Someone’s own words, such as an answer to a survey. Quotes in a row are kept apart by a line.',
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
