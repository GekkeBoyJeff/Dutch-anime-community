import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { NEWS_POST } from '@/modules/content/contentStoryData';

import PostBodyEditor from './PostBodyEditor';

const meta: Meta<typeof PostBodyEditor> = {
	title: 'Dashboard/Content/PostBodyEditor',
	component: PostBodyEditor,
	args: {
		value: NEWS_POST.body,
		isEditable: true,
		onChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof PostBodyEditor>;

export const Default: Story = {};
