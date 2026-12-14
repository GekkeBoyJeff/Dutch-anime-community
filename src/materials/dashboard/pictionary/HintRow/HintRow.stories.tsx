// Storybook stories for HintRow: a hint still closed, which a tap opens (Default); a hint open without being drawn, as
// the preview beside an anime's hints shows the first (Open); and the hint the player draws, open in yellow with its
// kind and "Je tekent" (Drawn).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import type { AnimeHint } from '@/data/pictionary/animeHints';

import HintRow from './HintRow';

// The three hints of Attack on Titan: a place, an object and a character.
export const ANIME_HINTS: AnimeHint[] = [
	{
		kind: 'place',
		text: 'De muren rond de stad',
	},
	{
		kind: 'object',
		text: 'Het 3D-manoeuvreertuig',
	},
	{
		kind: 'character',
		text: 'Mikasa met haar rode sjaal',
	},
];

const meta: Meta<typeof HintRow> = {
	title: 'Dashboard/Pictionary/HintRow',
	component: HintRow,
	// ANIME_HINTS is shared data, not a story: a round's stories show the same hints.
	excludeStories: ['ANIME_HINTS'],
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		column: 4,
		docs: {
			description: {
				component: 'One of an anime\'s hints in Anime Pictionary as a row: its number, then closed "Hint n · Tik om te openen" with an eye, which a tap opens, or open its kind with the kind\'s icon and its words, in yellow with what it is to the drawer once it is drawn ("Je tekent", "Erbij"). Closed and open it is as high, so nothing moves when a hint opens.',
			},
		},
	},
	args: {
		hint: null,
		number: 1,
		onOpen: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof HintRow>;

export const Default: Story = {};

export const Open: Story = {
	args: {
		hint: ANIME_HINTS[0] ?? null,
	},
};

export const Drawn: Story = {
	args: {
		hint: ANIME_HINTS[1] ?? null,
		number: 2,
		tag: 'Je tekent',
	},
};
