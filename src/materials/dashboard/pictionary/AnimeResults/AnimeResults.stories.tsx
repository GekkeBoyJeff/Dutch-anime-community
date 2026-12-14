// Storybook stories for AnimeResults: five series found, three with their hints and two grey without, with the line
// that hints are made in the library (Default); and a search for a film among the series, with the line that says
// Your Name. is a film and the button that shows the films (OtherKind). While the search runs (`isSearching` in the
// controls) it holds empty covers.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { PICTIONARY_ANIME, YOUR_NAME } from '@/materials/dashboard/pictionary/AnimeStack/AnimeStack.stories';

import AnimeResults from './AnimeResults';

const meta: Meta<typeof AnimeResults> = {
	title: 'Dashboard/Pictionary/AnimeResults',
	component: AnimeResults,
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		docs: {
			description: {
				component: 'What a search for an anime found, best first, as a grid of covers that each say how many hints the anime has: only one with all three can be drawn. While the search runs it holds empty covers in their place; when the anime someone means is of another kind, it says so with a button to look there; and when nothing is found it offers to search in every kind or to go back to the stack.',
			},
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
	args: {
		text: 'a',
		items: PICTIONARY_ANIME.slice(0, 5).map((anime, index) => ({
			anime,
			hintCount: index < 3 ? 3 : 0,
		})),
		otherKindAnime: null,
		typeBucket: 'series',
		catalogCount: 19214,
		isSearching: false,
		onChoose: fn(),
		onKindChange: fn(),
		onClear: fn(),
		onOwnIdea: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof AnimeResults>;

export const Default: Story = {};

export const OtherKind: Story = {
	args: {
		text: 'your name',
		items: [],
		otherKindAnime: YOUR_NAME,
	},
};
