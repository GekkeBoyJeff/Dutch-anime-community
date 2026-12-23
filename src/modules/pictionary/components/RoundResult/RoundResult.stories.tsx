// Storybook stories for RoundResult: round 12, Attack on Titan, drawn on this screen and guessed in 0:42 with hint 2 as
// the hint drawn, while the "Publieksscherm" shows the answer (Default); the same round nobody guessed before its 1:30
// ran out (NotGuessed); a round drawn on paper, with the anime's cover in the place of the drawing and no "Tekening
// bewaren" (OnPaper); and a round without a card whose anime is not named yet, with the field that asks which it was
// (OwnIdea). The page holds the round, so the buttons and the anime named are only reported.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { ATTACK_ON_TITAN, PICTIONARY_ANIME } from '@/modules/pictionary/components/AnimeStack/AnimeStack.stories';
import { STORY_DRAWING } from '@/modules/pictionary/components/DrawingView/DrawingView.stories';
import { ANIME_HINTS } from '@/modules/pictionary/components/HintRow/HintRow.stories';
import type { RoundAnswer } from '@/modules/pictionary/lib/formatRoundOutcome';
import { getDisplayTitle } from '@/modules/pictionary/lib/readAnimeCatalog';
import type { PictionaryDrawing } from '@/modules/pictionary/lib/renderDrawing';
import { OWN_IDEA_TITLE } from '@/modules/pictionary/lib/savedRound';

import RoundResult from './RoundResult';

// How the round of the stories ended: Attack on Titan, guessed in 0:42 at Story Con. The "Publieksscherm" and the stamp
// show the same answer.
export const STORY_ROUND_ANSWER: RoundAnswer = {
	title: getDisplayTitle(ATTACK_ON_TITAN),
	guessedAfterSeconds: 42,
	eventName: 'Story Con',
	day: 'Zaterdag 7 maart 2099',
};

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
	// STORY_ROUND_ANSWER is shared data, not a story.
	excludeStories: ['STORY_ROUND_ANSWER'],
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		docs: {
			description: {
				component: 'How a round of Anime Pictionary ended, on the drawer\'s screen: the drawing with DAC\'s stamp in it (for a round drawn on paper, the anime\'s cover), the round\'s number and anime (for a round without a card not named yet, with the field to name it), whether it was guessed, and its facts (the time, the hint drawn and today\'s guessed rounds), with "Tekening bewaren", "Terug naar het overzicht" and "Volgende ronde". On a phone the facts are a list and the buttons stand under each other.',
			},
			story: {
				inline: false,
				height: '52rem',
			},
		},
	},
	args: {
		number: 12,
		answer: STORY_ROUND_ANSWER,
		drawnSeconds: 42,
		isTimeUp: false,
		hints: ANIME_HINTS,
		drawnHints: [1],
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
		answer: {
			...STORY_ROUND_ANSWER,
			guessedAfterSeconds: null,
		},
		drawnSeconds: 90,
		isTimeUp: true,
		todayCount: {
			guessed: 25,
			played: 34,
		},
	},
};

export const OnPaper: Story = {
	args: {
		drawing: null,
		media: { src: '/media/demo.png' },
	},
};

export const OwnIdea: Story = {
	args: {
		hints: [],
		drawnHints: [],
		answer: {
			...STORY_ROUND_ANSWER,
			title: OWN_IDEA_TITLE,
		},
		onAnimeName: fn(),
	},
};
