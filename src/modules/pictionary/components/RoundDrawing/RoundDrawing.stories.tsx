// Storybook stories for RoundDrawing: a round of Attack on Titan before its time starts, every hint closed and "Start de
// tijd" waiting (Default); the same with hint 2 open, large on the sheet (HintOpen); drawing on this screen, with hint 3
// opened as well (OnScreen); drawing on paper, the clock on the sheet (OnPaper); the time up, with the dialog that asks
// how it ended (TimeUp); and drawing on this screen without a card, with the field that names the anime still empty
// (OwnIdea). The page holds the round, so a tap on a hint, "Start de tijd", "Geraden!" or an anime named is only
// reported.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { ATTACK_ON_TITAN, PICTIONARY_ANIME } from '@/modules/pictionary/components/AnimeStack/AnimeStack.stories';
import { STORY_DRAWING } from '@/modules/pictionary/components/DrawingView/DrawingView.stories';
import { ANIME_HINTS } from '@/modules/pictionary/components/HintRow/HintRow.stories';
import { EMPTY_DRAWING } from '@/modules/pictionary/lib/renderDrawing';

import RoundDrawing from './RoundDrawing';

// The round starts at noon; the clock is read 18 seconds later, with 1:12 of its 1:30 left, or after the whole time,
// when it is up.
const ROUND_START = Date.parse('2026-01-01T12:00:00Z');
const ROUND_SECONDS = 90;
const DRAWING_NOW = ROUND_START + 18 * 1000;

const meta: Meta<typeof RoundDrawing> = {
	title: 'Dashboard/Pictionary/RoundDrawing',
	component: RoundDrawing,
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		docs: {
			description: {
				component: 'A round of Anime Pictionary from the first hint to how it ended: the sheet, where the player opens a hint and starts the time and then draws on this screen or sees the clock while drawing on paper, and beside it the panel with the anime and its hints, which only the drawer sees, with "Geraden!" to end it; in a round without a card the panel holds the player\'s own idea instead, with the field where they name its anime. On a tablet and a phone the panel stands under the sheet; on a phone, while the time runs, it holds only the hints opened.',
			},
			story: {
				inline: false,
				height: '48rem',
			},
		},
	},
	args: {
		anime: ATTACK_ON_TITAN,
		catalog: {
			data: PICTIONARY_ANIME,
		},
		hints: ANIME_HINTS,
		round: {
			isOwnIdea: false,
			malId: ATTACK_ON_TITAN.mal_id,
			drawnHints: [],
			number: null,
			startedAt: null,
			extraSeconds: 0,
			hasNoLimit: false,
		},
		roundSeconds: ROUND_SECONDS,
		now: ROUND_START,
		drawingPlace: 'screen',
		drawing: EMPTY_DRAWING,
		onDrawingChange: fn(),
		onRoundChange: fn(),
		onOwnIdea: fn(),
		onStart: fn(),
		onSkip: fn(),
		onEnd: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof RoundDrawing>;

export const Default: Story = {};

export const HintOpen: Story = {
	args: {
		round: {
			isOwnIdea: false,
			malId: ATTACK_ON_TITAN.mal_id,
			drawnHints: [1],
			number: null,
			startedAt: null,
			extraSeconds: 0,
			hasNoLimit: false,
		},
	},
};

export const OnScreen: Story = {
	args: {
		round: {
			isOwnIdea: false,
			malId: ATTACK_ON_TITAN.mal_id,
			drawnHints: [1, 2],
			number: 12,
			startedAt: ROUND_START,
			extraSeconds: 0,
			hasNoLimit: false,
		},
		now: DRAWING_NOW,
		drawing: STORY_DRAWING,
	},
};

export const OnPaper: Story = {
	args: {
		round: {
			isOwnIdea: false,
			malId: ATTACK_ON_TITAN.mal_id,
			drawnHints: [1],
			number: 12,
			startedAt: ROUND_START,
			extraSeconds: 0,
			hasNoLimit: false,
		},
		now: DRAWING_NOW,
		drawingPlace: 'paper',
	},
};

export const TimeUp: Story = {
	args: {
		round: {
			isOwnIdea: false,
			malId: ATTACK_ON_TITAN.mal_id,
			drawnHints: [1],
			number: 12,
			startedAt: ROUND_START,
			extraSeconds: 0,
			hasNoLimit: false,
		},
		now: ROUND_START + ROUND_SECONDS * 1000,
		drawing: STORY_DRAWING,
	},
};

export const OwnIdea: Story = {
	args: {
		anime: null,
		hints: [],
		round: {
			isOwnIdea: true,
			malId: null,
			drawnHints: [],
			number: 12,
			startedAt: ROUND_START,
			extraSeconds: 0,
			hasNoLimit: false,
		},
		now: DRAWING_NOW,
		drawing: STORY_DRAWING,
	},
};
