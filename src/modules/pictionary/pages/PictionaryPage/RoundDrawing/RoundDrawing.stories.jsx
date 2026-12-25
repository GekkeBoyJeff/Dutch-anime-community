import { fn } from 'storybook/test';

import { EMPTY_DRAWING } from '@/modules/pictionary/lib/renderDrawing';
import {
	ANIME_HINTS,
	ATTACK_ON_TITAN,
	PICTIONARY_ANIME,
	STORY_DRAWING,
	STORY_ROUND,
} from '@/modules/pictionary/pictionaryStoryData';

import RoundDrawing from './RoundDrawing';

// The round starts at noon; the clock is read 18 seconds later, with 1:12 of its 1:30 left, or after the whole time,
// when it is up.
const ROUND_START = Date.parse('2026-01-01T12:00:00Z');
const ROUND_SECONDS = 90;
const DRAWING_NOW = ROUND_START + 18 * 1000;

const meta = {
	title: 'Dashboard/Pictionary/RoundDrawing',
	component: RoundDrawing,
	parameters: {
		fullScreenTool: true,
		docs: {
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
		round: STORY_ROUND,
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

export const Default = {};

export const HintOpen = {
	args: {
		round: {
			...STORY_ROUND,
			drawnHints: [1],
		},
	},
};

export const OnScreen = {
	args: {
		round: {
			...STORY_ROUND,
			drawnHints: [1, 2],
			number: 12,
			startedAt: ROUND_START,
		},
		now: DRAWING_NOW,
		drawing: STORY_DRAWING,
	},
};

export const OnPaper = {
	args: {
		round: {
			...STORY_ROUND,
			drawnHints: [1],
			number: 12,
			startedAt: ROUND_START,
		},
		now: DRAWING_NOW,
		drawingPlace: 'paper',
	},
};

export const TimeUp = {
	args: {
		round: {
			...STORY_ROUND,
			drawnHints: [1],
			number: 12,
			startedAt: ROUND_START,
		},
		now: ROUND_START + ROUND_SECONDS * 1000,
		drawing: STORY_DRAWING,
	},
};

export const OwnIdea = {
	args: {
		anime: null,
		hints: [],
		round: {
			...STORY_ROUND,
			isOwnIdea: true,
			malId: null,
			number: 12,
			startedAt: ROUND_START,
		},
		now: DRAWING_NOW,
		drawing: STORY_DRAWING,
	},
};
