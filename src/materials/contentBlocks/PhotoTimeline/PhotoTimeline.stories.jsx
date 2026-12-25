import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import PhotoTimeline from './PhotoTimeline';
import { photoTimelineEditor } from './PhotoTimeline.editor';

const meta: Meta<typeof PhotoTimeline> = {
	title: 'ContentBlocks/Lijsten/PhotoTimeline',
	component: PhotoTimeline,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

type Story = StoryObj<typeof PhotoTimeline>;

export const Default: Story = {
	args: photoTimelineEditor.startProps,
};
