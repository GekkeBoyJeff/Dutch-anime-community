import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { STORY_DRAWING } from '@/modules/pictionary/pictionaryStoryData';

import DrawingView from './DrawingView';

const meta: Meta<typeof DrawingView> = {
	title: 'Dashboard/Pictionary/DrawingView',
	component: DrawingView,
	parameters: {
		fullScreenTool: true,
		docs: {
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
