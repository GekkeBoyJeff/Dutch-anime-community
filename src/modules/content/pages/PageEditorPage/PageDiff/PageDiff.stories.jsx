import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { PAGE_CHANGES } from '@/modules/content/contentStoryData';

import PageDiff from './PageDiff';

const meta: Meta<typeof PageDiff> = {
	title: 'Dashboard/Content/PageDiff',
	component: PageDiff,
	args: {
		items: PAGE_CHANGES,
		onGoTo: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof PageDiff>;

export const Default: Story = {};
