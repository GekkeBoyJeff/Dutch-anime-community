import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import PictureSteps from './PictureSteps';
import { pictureStepsEditor } from './PictureSteps.editor';

const meta: Meta<typeof PictureSteps> = {
	title: 'ContentBlocks/Lijsten/PictureSteps',
	component: PictureSteps,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

type Story = StoryObj<typeof PictureSteps>;

export const Default: Story = {
	args: pictureStepsEditor.startProps,
};
