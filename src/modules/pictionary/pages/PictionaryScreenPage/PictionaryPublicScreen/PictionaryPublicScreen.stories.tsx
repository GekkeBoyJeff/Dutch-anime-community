import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import {
	ANIME_HINTS,
	STORY_DRAWING,
	STORY_ENDED_ROUND,
	STORY_EVENT_NAME,
	STORY_ROUND,
	TODAY_DRAWINGS,
} from '@/modules/pictionary/pictionaryStoryData';

import PictionaryPublicScreen from './PictionaryPublicScreen';

// When the round's time started, and the time the clock is read at: 18 seconds later, so 1:12 of its 1:30 is left.
const STARTED_AT = Date.UTC(2099, 2, 7, 13, 0, 0);
const NOW = STARTED_AT + 18_000;

// Round 12 of the day, Attack on Titan, with its second hint opened.
const STARTED_ROUND = {
	...STORY_ROUND,
	drawnHints: [1],
	number: 12,
	startedAt: STARTED_AT,
};

const meta: Meta<typeof PictionaryPublicScreen> = {
	title: 'Dashboard/Pictionary/PictionaryPublicScreen',
	component: PictionaryPublicScreen,
	parameters: {
		layout: 'fullscreen',
		fullScreenTool: true,
		docs: {
			story: {
				inline: false,
				height: '45rem',
			},
		},
	},
	args: {
		state: {
			phase: 'waiting',
			eventName: STORY_EVENT_NAME,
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

export const NotConnected: Story = {
	args: {
		isConnected: false,
	},
};

export const Waiting: Story = {
	args: {
		isFullScreen: true,
	},
};

export const Drawing: Story = {
	args: {
		state: {
			phase: 'drawing',
			round: STARTED_ROUND,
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
			round: STARTED_ROUND,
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
			round: STORY_ENDED_ROUND,
			eventName: STORY_EVENT_NAME,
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
			round: STORY_ENDED_ROUND,
			eventName: STORY_EVENT_NAME,
			drawnHints: ANIME_HINTS.slice(1, 2),
		},
		isFullScreen: true,
	},
};
