import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { STORY_ROUND_ANSWER } from '@/modules/pictionary/pictionaryStoryData';

import RoundStamp from './RoundStamp';

const meta: Meta<typeof RoundStamp> = {
	title: 'Dashboard/Pictionary/RoundStamp',
	component: RoundStamp,
	parameters: {
		fullScreenTool: true,
	},
	args: {
		eventName: STORY_ROUND_ANSWER.eventName,
		day: STORY_ROUND_ANSWER.day,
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
