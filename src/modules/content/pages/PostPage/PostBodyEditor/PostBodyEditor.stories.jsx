import { fn } from 'storybook/test';

import { NEWS_POST } from '@/modules/content/contentStoryData';

import PostBodyEditor from './PostBodyEditor';

const meta = {
	title: 'Dashboard/Content/PostBodyEditor',
	component: PostBodyEditor,
	args: {
		value: NEWS_POST.body,
		isEditable: true,
		onChange: fn(),
	},
};

export default meta;

export const Default = {};
