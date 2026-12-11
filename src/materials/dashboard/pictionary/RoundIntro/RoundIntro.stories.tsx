// Storybook stories for RoundIntro: the start of a round of Attack on Titan, with its cover, what it is about and its
// three hints, closed until "Toon hints" (Default). The page holds the picked hint, so a tap on a hint is only reported;
// with the hints closed, "Start de ronde" counts 3, 2, 1 over the screen and then reports the start.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { ATTACK_ON_TITAN } from '@/materials/dashboard/pictionary/AnimeStack/AnimeStack.stories';
import { ANIME_HINTS } from '@/materials/dashboard/pictionary/HintTile/HintTile.stories';

import RoundIntro from './RoundIntro';

// What the anime is about, as the page makes it from AniList's description: its first paragraph as plain text.
export const ANIME_DESCRIPTION = 'Humanity lives behind three huge walls that keep out the giants who hunt them. When the outer wall falls, a boy swears to fight back.';

const meta: Meta<typeof RoundIntro> = {
	title: 'Dashboard/Pictionary/RoundIntro',
	component: RoundIntro,
	// ANIME_DESCRIPTION is shared data, not a story: the game's page answers AniList with it.
	excludeStories: ['ANIME_DESCRIPTION'],
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		docs: {
			description: {
				component: 'The start of a round of Anime Pictionary: the anime the player draws, with its cover and what it is about, its hints, and a tile with things the anime is known for that have no picture. The hints stay closed until the player opens them, because the audience may see this screen; with them open, the player picks one to draw.',
			},
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
	args: {
		anime: ATTACK_ON_TITAN,
		hints: ANIME_HINTS,
		words: [],
		text: ANIME_DESCRIPTION,
		chosenHintIndex: null,
		roundSeconds: 60,
		onPick: fn(),
		onStart: fn(),
		onBack: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof RoundIntro>;

export const Default: Story = {};
