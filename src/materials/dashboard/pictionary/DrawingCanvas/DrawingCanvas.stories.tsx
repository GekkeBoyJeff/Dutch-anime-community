// Storybook stories for DrawingCanvas: the paper with a face drawn on it and the tools on it (Default). The drawing is
// the story's data and the canvas only reports a new line, so a line drawn in the story does not stay; the tools' own
// choices (pen, marker, eraser, colour) do work.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { STORY_DRAWING } from '@/materials/dashboard/pictionary/DrawingView/DrawingView.stories';

import DrawingCanvas from './DrawingCanvas';

const meta: Meta<typeof DrawingCanvas> = {
	title: 'Dashboard/Pictionary/DrawingCanvas',
	component: DrawingCanvas,
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		docs: {
			description: {
				component: 'The paper a player of Anime Pictionary draws on, on this device\'s screen, with a finger, a pen or the mouse; on it the tools: the pen, the marker and the eraser, five colours, undo and clear. Two fingers zoom in on the paper.',
			},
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
