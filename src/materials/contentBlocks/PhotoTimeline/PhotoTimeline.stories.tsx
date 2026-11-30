// Storybook stories for the PhotoTimeline block. Default shows it as a new block starts in the page editor (its
// startProps).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import PhotoTimeline from './PhotoTimeline';
import { photoTimelineEditor } from './PhotoTimeline.editor';

const meta: Meta<typeof PhotoTimeline> = {
	title: 'ContentBlocks/Lijsten/PhotoTimeline',
	component: PhotoTimeline,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'How DAC grew, as moments on a dotted gold line: the year large on one side and a tilted photo with one sentence on the other, taking turns; on a phone the line runs on the left. The line ends in an open point for the year still being written.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof PhotoTimeline>;

export const Default: Story = {
	args: photoTimelineEditor.startProps,
};
