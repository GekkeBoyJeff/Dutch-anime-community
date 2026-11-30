// Storybook stories for the PictureSteps block. Default shows it as a new block starts in the page editor (its
// startProps).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import PictureSteps from './PictureSteps';
import { pictureStepsEditor } from './PictureSteps.editor';

const meta: Meta<typeof PictureSteps> = {
	title: 'ContentBlocks/Lijsten/PictureSteps',
	component: PictureSteps,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'How to join, step by step: each step has a number, a title, a sentence or two and a picture of what you will see. Four side by side on a desktop; on a tablet the picture stands beside the words, on a phone above them.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof PictureSteps>;

export const Default: Story = {
	args: pictureStepsEditor.startProps,
};
