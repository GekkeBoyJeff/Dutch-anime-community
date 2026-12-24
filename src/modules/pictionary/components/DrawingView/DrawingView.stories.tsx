// Storybook stories for DrawingView: a finished drawing of a face, as large as fits in its box and in its own shape
// (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { STORY_DRAWING } from '@/modules/pictionary/pictionaryStoryData';

import DrawingView from './DrawingView';

const meta: Meta<typeof DrawingView> = {
	title: 'Dashboard/Pictionary/DrawingView',
	component: DrawingView,
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		docs: {
			description: {
				component: 'A drawing of Anime Pictionary, shown as large as fits in the box around it and in its own shape, also while it is being made: on the audience\'s screen and at the end of a round.',
			},
			story: {
				inline: false,
				height: '32rem',
			},
		},
	},
	args: {
		drawing: STORY_DRAWING,
	},
};

export default meta;

type Story = StoryObj<typeof DrawingView>;

export const Default: Story = {};
