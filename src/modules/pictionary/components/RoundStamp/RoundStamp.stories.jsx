import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { STORY_EVENT_NAME } from '@/modules/pictionary/pictionaryStoryData';

import RoundStamp from './RoundStamp';

const meta: Meta<typeof RoundStamp> = {
	title: 'Dashboard/Pictionary/RoundStamp',
	component: RoundStamp,
	parameters: {
		fullScreenTool: true,
	},
	args: {
		eventName: STORY_EVENT_NAME,
		day: 'Zaterdag 7 maart 2099',
		size: 's',
	},
};

export default meta;

type Story = StoryObj<typeof RoundStamp>;

export const Default: Story = {};

export const Large: Story = {
	args: {
		size: 'l',
	},
};
