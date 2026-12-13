// Storybook stories for AnimeCard: Attack on Titan as the card on top of the stack, with its year, kind, episodes,
// title and three genres over its cover (Default). It stands as wide as one card of the stack.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { ATTACK_ON_TITAN } from '@/materials/dashboard/pictionary/AnimeStack/AnimeStack.stories';

import AnimeCard from './AnimeCard';

const meta: Meta<typeof AnimeCard> = {
	title: 'Dashboard/Pictionary/AnimeCard',
	component: AnimeCard,
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		column: 4,
		docs: {
			description: {
				component: 'One anime in the stack of Anime Pictionary: its cover, and over the bottom of it the year, kind and episodes, the title and three genres. The stack fades the words out on a card that lies behind another.',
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
