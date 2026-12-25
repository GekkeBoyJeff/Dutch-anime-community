import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import type { PictionaryDrawing } from '@/modules/pictionary/lib/renderDrawing';
import { OWN_IDEA_TITLE } from '@/modules/pictionary/lib/savedRound';
import {
	ANIME_HINTS,
	ATTACK_ON_TITAN,
	PICTIONARY_ANIME,
	STORY_DRAWING,
	STORY_ENDED_ROUND,
	STORY_EVENT_NAME,
} from '@/modules/pictionary/pictionaryStoryData';

import RoundResult from './RoundResult';

// The face of the stories on a sheet as wide as a laptop's, a quarter lower than wide: its lines a fifth of the width
// higher, so it stands in the middle.
const LANDSCAPE_DRAWING: PictionaryDrawing = {
	...STORY_DRAWING,
	aspect: 3 / 4,
	steps: STORY_DRAWING.steps.map((step) => ({
		...step,
		points: step.points.map((value, index) => (index % 2 === 1 ? value - 0.2 : value)),
	})),
};

const meta: Meta<typeof RoundResult> = {
	title: 'Dashboard/Pictionary/RoundResult',
	component: RoundResult,
	parameters: {
		fullScreenTool: true,
		docs: {
			story: {
				inline: false,
				height: '52rem',
			},
		},
	},
	args: {
		round: STORY_ENDED_ROUND,
		eventName: STORY_EVENT_NAME,
		hints: ANIME_HINTS,
		todayCount: {
			guessed: 26,
			played: 34,
		},
		isOnPublicScreen: true,
		drawing: LANDSCAPE_DRAWING,
		onSave: fn(),
		onOverview: fn(),
		onNext: fn(),
		catalog: {
			data: PICTIONARY_ANIME,
		},
	},
};

export default meta;

type Story = StoryObj<typeof RoundResult>;

export const Default: Story = {};

export const NotGuessed: Story = {
	args: {
		round: {
			...STORY_ENDED_ROUND,
			guessedAfterSeconds: null,
			drawnSeconds: 90,
			isTimeUp: true,
		},
		todayCount: {
			guessed: 25,
			played: 34,
		},
	},
};

export const OnPaper: Story = {
	args: {
		drawing: null,
	},
};

export const OwnIdea: Story = {
	args: {
		hints: [],
		round: {
			...STORY_ENDED_ROUND,
			isOwnIdea: true,
			malId: null,
			title: OWN_IDEA_TITLE,
			picture: null,
			drawnHints: [],
		},
		onAnimeName: fn(),
	},
};
