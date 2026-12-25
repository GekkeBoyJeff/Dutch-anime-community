import { fn } from 'storybook/test';

import { PAGE_CHANGES } from '@/modules/content/contentStoryData';

import PageDiff from './PageDiff';

const meta = {
	title: 'Dashboard/Content/PageDiff',
	component: PageDiff,
	args: {
		items: PAGE_CHANGES,
		onGoTo: fn(),
	},
};

export default meta;

export const Default = {};
