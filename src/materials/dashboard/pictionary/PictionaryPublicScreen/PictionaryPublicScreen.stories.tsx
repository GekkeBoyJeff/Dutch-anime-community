// Storybook stories for PictionaryPublicScreen: the setup card the host sees when the window opens, without the game
// (Default); "Raad de anime!" between rounds in full screen (Waiting); a drawing as it is made (Drawing); and the
// answer, guessed in 0:42 at Story Con (Answer).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { STORY_DRAWING } from '@/materials/dashboard/pictionary/DrawingView/DrawingView.stories';
import { STORY_ROUND_ANSWER } from '@/materials/dashboard/pictionary/RoundResult/RoundResult.stories';

import PictionaryPublicScreen from './PictionaryPublicScreen';

const meta: Meta<typeof PictionaryPublicScreen> = {
	title: 'Dashboard/Pictionary/PictionaryPublicScreen',
	component: PictionaryPublicScreen,
	parameters: {
		layout: 'fullscreen',
		fullScreenTool: true,
		docs: {
			description: {
				component: 'What the audience sees on the "Publieksscherm" of Anime Pictionary: the setup card until it is in full screen, "Raad de anime!" between rounds, the drawing as it is made, and the answer with DAC\'s stamp; never the hints.',
			},
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
	args: {
		state: { phase: 'waiting' },
		live: null,
		isConnected: false,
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
		isConnected: true,
		isFullScreen: true,
	},
};

export const Drawing: Story = {
	args: {
		state: {
			phase: 'drawing',
			drawing: STORY_DRAWING,
		},
		isConnected: true,
		isFullScreen: true,
	},
};

export const Answer: Story = {
	args: {
		state: {
			phase: 'answer',
			drawing: STORY_DRAWING,
			answer: STORY_ROUND_ANSWER,
		},
		isConnected: true,
		isFullScreen: true,
	},
};
