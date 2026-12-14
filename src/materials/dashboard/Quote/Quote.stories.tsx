// Storybook stories for Quote: someone's own words, with who wrote them under it.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Quote from './Quote';

const meta: Meta<typeof Quote> = {
	title: 'Dashboard/Quote',
	component: Quote,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'Someone’s own words, such as an answer to a survey, with a `caption` under it that says who wrote them. Quotes in a row are kept apart by a line.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof Quote>;

export const Default: Story = {
	args: {
		text: 'Mijn trein naar huis gaat om 15:30.',
		caption: 'Gaf een 2 · Anoniem',
	},
};
