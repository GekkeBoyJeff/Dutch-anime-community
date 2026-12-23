// Storybook stories for HintFields: the hints of Spy x Family with its first hint written, a character in four words,
// and two rows that wait for the next ones (Default). The fields stay as the args hold them: the page that places them
// keeps what is typed.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import type { AnimeHint } from '@/modules/pictionary/data/animeHints';

import HintFields, { EMPTY_HINT_DRAFT } from './HintFields';

// The hand-written hints of the four series of the stack, by MAL id, as the column pictionary_anime.hints holds them.
// The third of Attack on Titan has more than six words, as a hint written before that rule may.
export const PICTIONARY_HINTS: Record<string, AnimeHint[]> = {
	16498: [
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
			text: 'Mikasa met haar rode sjaal om haar nek',
		},
	],
	50265: [
		{
			kind: 'character',
			text: 'Anya met haar pinda’s',
		},
		{
			kind: 'object',
			text: 'Het pistool van Loid',
		},
		{
			kind: 'creature',
			text: 'Bond, de grote witte hond',
		},
	],
	20583: [
		{
			kind: 'object',
			text: 'Een volleybal',
		},
		{
			kind: 'moment',
			text: 'Een smash over het net',
		},
		{
			kind: 'creature',
			text: 'Een kraai',
		},
	],
	52991: [
		{
			kind: 'object',
			text: 'Een toverstaf',
		},
		{
			kind: 'creature',
			text: 'Een mimic-kist',
		},
		{
			kind: 'power',
			text: 'Een spreuk die bloemen laat bloeien',
		},
	],
};

const meta: Meta<typeof HintFields> = {
	title: 'Dashboard/Pictionary/HintFields',
	component: HintFields,
	// Shared data, not a story: the library, the page of one anime's hints, a round and the game's page use the same
	// hints.
	excludeStories: ['PICTIONARY_HINTS'],
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		column: 6,
		docs: {
			description: {
				component: 'The hints of one anime of Anime Pictionary as rows to fill in and order: each row its number, its kind with the kind\'s icon, and what to draw with how many words it has (at most six), dragged by its grip, or moved with the arrow keys on it, into another order. A filled row is emptied with ×, and goes last; a text written before the six-word rule says it is too long. The page keeps what is typed and saves it.',
			},
		},
	},
	args: {
		items: [
			{
				kind: 'character',
				text: 'Anya met haar pinda’s',
			},
			EMPTY_HINT_DRAFT,
			EMPTY_HINT_DRAFT,
		],
		onItemsChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof HintFields>;

export const Default: Story = {};
