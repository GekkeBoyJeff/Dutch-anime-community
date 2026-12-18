// Storybook stories for PictionaryPublicScreen: the card the host sees when the window opens, connected to the game
// (Default); "Raad mee!" with today's drawings between rounds, in full screen (Waiting); round 12 drawn on the game's
// screen with 1:12 of its 1:30 left (Drawing); the same round drawn on paper, only its clock (OnPaper); and the answer,
// Attack on Titan guessed in 0:42 with the hint that was drawn (Answer), and the same drawn on paper (AnswerOnPaper).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { ATTACK_ON_TITAN } from '@/modules/pictionary/components/AnimeStack/AnimeStack.stories';
import { STORY_DRAWING } from '@/modules/pictionary/components/DrawingView/DrawingView.stories';
import { ANIME_HINTS } from '@/modules/pictionary/components/HintRow/HintRow.stories';
import { STORY_ROUND_ANSWER } from '@/modules/pictionary/components/RoundResult/RoundResult.stories';
import { TODAY_DRAWINGS } from '@/modules/pictionary/components/TodayDrawings/TodayDrawings.stories';
import type { PictionaryRound } from '@/modules/pictionary/lib/savedRound';

import PictionaryPublicScreen from './PictionaryPublicScreen';

// When the round's time started, and the time the clock is read at: 18 seconds later, so 1:12 of its 1:30 is left.
const STARTED_AT = Date.UTC(2099, 2, 7, 13, 0, 0);
const NOW = STARTED_AT + 18_000;

// Round 12 of the day, Attack on Titan, with its second hint opened.
const STORY_ROUND: PictionaryRound = {
	isOwnIdea: false,
	malId: ATTACK_ON_TITAN.mal_id,
	drawnHints: [1],
	number: 12,
	startedAt: STARTED_AT,
	extraSeconds: 0,
	hasNoLimit: false,
};

// Attack on Titan's cover, as the stories of the stack show it.
const STORY_COVER = { src: '/media/demo.png' };

const meta: Meta<typeof PictionaryPublicScreen> = {
	title: 'Dashboard/Pictionary/PictionaryPublicScreen',
	component: PictionaryPublicScreen,
	parameters: {
		layout: 'fullscreen',
		fullScreenTool: true,
		docs: {
			description: {
				component: 'What the audience sees on the "Publieksscherm" of Anime Pictionary, on DAC\'s yellow with the icons of the hint kinds: what to do with the window until it is in full screen, "Raad mee!" with today\'s drawings between rounds, the round\'s clock with the drawing as it is made (drawn on paper only the clock), and the answer with DAC\'s stamp once the round ended; never the hints before that.',
			},
			story: {
				inline: false,
				height: '45rem',
			},
		},
	},
	args: {
		state: {
			phase: 'waiting',
			eventName: STORY_ROUND_ANSWER.eventName ?? undefined,
		},
		live: null,
		now: NOW,
		todayDrawings: TODAY_DRAWINGS,
		isConnected: true,
		hasGameLeft: false,
		isFullScreen: false,
		onFullScreen: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof PictionaryPublicScreen>;

export const Default: Story = {};

export const Waiting: Story = {
	args: {
		isFullScreen: true,
	},
};

export const Drawing: Story = {
	args: {
		state: {
			phase: 'drawing',
			round: STORY_ROUND,
			roundSeconds: 90,
			drawing: STORY_DRAWING,
		},
		isFullScreen: true,
	},
};

export const OnPaper: Story = {
	args: {
		state: {
			phase: 'drawing',
			round: STORY_ROUND,
			roundSeconds: 90,
			drawing: null,
		},
		isFullScreen: true,
	},
};

export const Answer: Story = {
	args: {
		state: {
			phase: 'answer',
			drawing: STORY_DRAWING,
			answer: STORY_ROUND_ANSWER,
			media: STORY_COVER,
			drawnHints: ANIME_HINTS.slice(1, 2),
		},
		isFullScreen: true,
	},
};

export const AnswerOnPaper: Story = {
	args: {
		state: {
			phase: 'answer',
			drawing: null,
			answer: STORY_ROUND_ANSWER,
			media: STORY_COVER,
			drawnHints: ANIME_HINTS.slice(1, 2),
		},
		isFullScreen: true,
	},
};
