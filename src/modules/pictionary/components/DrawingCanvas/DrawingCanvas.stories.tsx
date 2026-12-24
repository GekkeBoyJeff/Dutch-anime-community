import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { STORY_DRAWING } from '@/modules/pictionary/pictionaryStoryData';

import DrawingCanvas from './DrawingCanvas';

const meta: Meta<typeof DrawingCanvas> = {
	title: 'Dashboard/Pictionary/DrawingCanvas',
	component: DrawingCanvas,
	parameters: {
		fullScreenTool: true,
		docs: {
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
	args: {
		drawing: STORY_DRAWING,
		onDrawingChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof DrawingCanvas>;

export const Default: Story = {};
