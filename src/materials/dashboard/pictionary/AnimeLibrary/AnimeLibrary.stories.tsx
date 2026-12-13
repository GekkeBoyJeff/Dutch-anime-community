// Storybook stories for AnimeLibrary: the library open, listing the two anime without a hand-picked hint with a picture,
// One Piece and Your Name., with the search through all six (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { PICTIONARY_ANIME } from '@/materials/dashboard/pictionary/AnimeStack/AnimeStack.stories';
import { PICTIONARY_HINT_ENTRIES, STORY_WIKI } from '@/materials/dashboard/pictionary/HintEditor/HintEditor.stories';

import AnimeLibrary from './AnimeLibrary';

const meta: Meta<typeof AnimeLibrary> = {
	title: 'Dashboard/Pictionary/AnimeLibrary',
	component: AnimeLibrary,
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		docs: {
			description: {
				component: 'The library of Anime Pictionary, for whoever may change "Apps": the anime without a hand-picked hint with a picture yet, which the stack leaves out, the best known first, and a search through every anime, to give one its hints or change them.',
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
			hints: PICTIONARY_HINT_ENTRIES,
			aliases: {},
			wikis: {
				16498: STORY_WIKI,
			},
		},
		onChoose: fn(),
		onClose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof AnimeLibrary>;

export const Default: Story = {};
