// Storybook stories for AnimeLibrary: the library open, listing Attack on Titan first, whose third hint has more than six
// words, then the two anime without three hints, One Piece and Your Name., with the search through all six (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { PICTIONARY_ANIME } from '@/materials/dashboard/pictionary/AnimeStack/AnimeStack.stories';
import { PICTIONARY_HINTS } from '@/materials/dashboard/pictionary/HintEditor/HintEditor.stories';

import AnimeLibrary from './AnimeLibrary';

const meta: Meta<typeof AnimeLibrary> = {
	title: 'Dashboard/Pictionary/AnimeLibrary',
	component: AnimeLibrary,
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		docs: {
			description: {
				component: 'The library of Anime Pictionary, for whoever may change "Apps": the anime whose hints need work, the best known first, and a search through every anime, to give one its hints or change them. First the anime with a hint of more than six words, written before that rule, then those without three hints, which the stack leaves out.',
			},
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
	args: {
		open: true,
		catalog: {
			data: PICTIONARY_ANIME,
		},
		animeById: new Map(PICTIONARY_ANIME.map((anime) => [anime.mal_id, anime])),
		hintList: {
			hints: PICTIONARY_HINTS,
			aliases: {},
		},
		onChoose: fn(),
		onClose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof AnimeLibrary>;

export const Default: Story = {};
