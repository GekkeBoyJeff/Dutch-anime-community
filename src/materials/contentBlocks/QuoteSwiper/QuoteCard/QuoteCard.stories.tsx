import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import QuoteCard from './QuoteCard';

const meta: Meta<typeof QuoteCard> = {
	title: 'Components/QuoteCard',
	component: QuoteCard,
};

export default meta;

type Story = StoryObj<typeof QuoteCard>;

export const Default: Story = {
	args: {
		quote: 'Mijn eerste con in m’n eentje, en toch stond ik op de groepsfoto.',
		member: {
			name: 'Name Surname',
			detail: 'Lid sinds 2019 · 12 keer bij de stand',
		},
	},
};
