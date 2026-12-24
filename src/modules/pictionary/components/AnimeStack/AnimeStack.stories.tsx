// Storybook stories for AnimeStack: four series with Attack on Titan on top, two tilted behind it and one waiting out of
// sight, with ↶ and → beside it and "Deze teken ik" under it (Default). The cards are not swapped by the story: a card
// thrown away flies off and comes back on top, because the stack's items stay the same. Without items (in the controls)
// it shows the empty card of a stack that is still shuffled.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { PICTIONARY_ANIME } from '@/modules/pictionary/pictionaryStoryData';

import AnimeStack from './AnimeStack';

const meta: Meta<typeof AnimeStack> = {
	title: 'Dashboard/Pictionary/AnimeStack',
	component: AnimeStack,
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		docs: {
			description: {
				component: 'The stack of anime a player chooses from: the card on top, which a finger or a mouse throws left for another or right to draw it, and the next two tilted behind it; beside it ↶ for the card before and → for another (on a phone beside "Deze teken ik" under it). The arrow keys and a presentation clicker go back and forth, and Enter chooses. While the anime are still shuffled it holds an empty card of the same size, and its buttons wait.',
			},
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
	args: {
		items: PICTIONARY_ANIME.slice(0, 4),
		canGoBack: false,
		onNext: fn(),
		onPrevious: fn(),
		onChoose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof AnimeStack>;

export const Default: Story = {};
