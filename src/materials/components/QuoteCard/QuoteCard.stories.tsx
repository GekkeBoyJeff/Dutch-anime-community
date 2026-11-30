import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import QuoteCard from './QuoteCard';

const meta: Meta<typeof QuoteCard> = {
	title: 'Components/QuoteCard',
	component: QuoteCard,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'A member in their own words, in the block of members\' stories, with how long they are a member and how often they came by the stand. `isLarge` makes it the large quote that opens the block.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof QuoteCard>;

export const Default: Story = {
	args: {
		quote: 'Op de stand kun je even zitten als het te druk wordt, en er is altijd iemand om mee rond te lopen.',
		member: {
			name: 'Name Surname',
			avatarUrl: '/media/demo-avatar.jpg',
			detail: 'Lid sinds 2020 · 18 keer bij de stand',
		},
	},
};

export const Large: Story = {
	args: {
		isLarge: true,
		quote: 'Mijn eerste con in m’n eentje, en toch stond ik op de groepsfoto.',
		member: {
			name: 'Name Surname',
			avatarUrl: '/media/demo-avatar.jpg',
			detail: 'Lid sinds 2019 · 12 keer bij de stand',
		},
	},
};
