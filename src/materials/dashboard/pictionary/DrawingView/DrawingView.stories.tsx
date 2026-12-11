// Storybook stories for DrawingView: a finished drawing of a face, as large as fits in its box and in its own shape
// (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import type { PictionaryDrawing } from '@/lib/pictionary/renderDrawing';

import DrawingView from './DrawingView';

// A face drawn on a canvas three wide by four high: its outline, the area inside filled with a skin colour, two eyes as
// dots and a smile. A point is [x, y] as fractions of the canvas width, so the drawing keeps its shape at any size.
export const STORY_DRAWING: PictionaryDrawing = {
	aspect: 4 / 3,
	steps: [
		{
			kind: 'stroke',
			color: '#1f1620',
			width: 0.012,
			points: [
				0.75, 0.6,
				0.716, 0.75,
				0.625, 0.86,
				0.5, 0.9,
				0.375, 0.86,
				0.284, 0.75,
				0.25, 0.6,
				0.284, 0.45,
				0.375, 0.34,
				0.5, 0.3,
				0.625, 0.34,
				0.716, 0.45,
				0.75, 0.6,
			],
		},
		{
			kind: 'fill',
			color: '#efc6a5',
			x: 0.5,
			y: 0.6,
		},
		{
			kind: 'stroke',
			color: '#1f1620',
			width: 0.024,
			points: [
				0.42, 0.54,
			],
		},
		{
			kind: 'stroke',
			color: '#1f1620',
			width: 0.024,
			points: [
				0.58, 0.54,
			],
		},
		{
			kind: 'stroke',
			color: '#b8372e',
			width: 0.012,
			points: [
				0.4, 0.68,
				0.45, 0.73,
				0.5, 0.75,
				0.55, 0.73,
				0.6, 0.68,
			],
		},
	],
	live: null,
};

const meta: Meta<typeof DrawingView> = {
	title: 'Dashboard/Pictionary/DrawingView',
	component: DrawingView,
	// STORY_DRAWING is shared data, not a story: the canvas and the end of a round show the same drawing.
	excludeStories: ['STORY_DRAWING'],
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
