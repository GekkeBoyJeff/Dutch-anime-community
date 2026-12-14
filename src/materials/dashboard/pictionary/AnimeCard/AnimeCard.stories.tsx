// Storybook stories for AnimeCard: Attack on Titan as the card on top of the stack, with its title, year, kind,
// episodes and three genres in a white panel over the bottom of its cover (Default). It stands as wide as one card of
// the stack; in the stack it is as high as the stack's card.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { ATTACK_ON_TITAN } from '@/materials/dashboard/pictionary/AnimeStack/AnimeStack.stories';

import AnimeCard from './AnimeCard';

const meta: Meta<typeof AnimeCard> = {
	title: 'Dashboard/Pictionary/AnimeCard',
	component: AnimeCard,
	parameters: {
		layout: 'padded',
		column: 4,
		docs: {
			description: {
				component: 'One anime in the stack of Anime Pictionary: its cover, and over the bottom of it a white panel with the title, the year, kind and episodes, and from a tablet up three genres. The stack fades the panel out on a card that lies behind another, which then shows only its cover.',
			},
		},
	},
	args: {
		anime: ATTACK_ON_TITAN,
	},
};

export default meta;

type Story = StoryObj<typeof AnimeCard>;

export const Default: Story = {};
