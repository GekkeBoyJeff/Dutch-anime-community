import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { ATTACK_ON_TITAN } from '@/modules/pictionary/pictionaryStoryData';

import AnimeCard from './AnimeCard';

const meta: Meta<typeof AnimeCard> = {
	title: 'Dashboard/Pictionary/AnimeCard',
	component: AnimeCard,
	parameters: {
		column: 4,
	},
	args: {
		anime: ATTACK_ON_TITAN,
	},
};

export default meta;

type Story = StoryObj<typeof AnimeCard>;

export const Default: Story = {};
