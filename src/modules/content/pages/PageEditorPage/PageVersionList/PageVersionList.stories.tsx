import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { HEADER_BLOCK, LIVE_BLOCKS, PAGE_CHANGES, PAGE_SETTINGS } from '@/modules/content/contentStoryData';

import PageVersionList from './PageVersionList';

const meta: Meta<typeof PageVersionList> = {
	title: 'Dashboard/Content/PageVersionList',
	component: PageVersionList,
	parameters: {
		column: 4,
	},
	args: {
		items: [
			{
				id: 21,
				blocks: LIVE_BLOCKS,
				decidedAt: '2026-11-20T10:00:00Z',
				approverName: 'Second',
				settings: PAGE_SETTINGS,
			},
			{
				id: 20,
				blocks: [HEADER_BLOCK],
				decidedAt: '2026-11-15T12:00:00Z',
				approverName: 'Second',
				settings: PAGE_SETTINGS,
			},
		],
		changes: PAGE_CHANGES,
		draftAuthor: 'Name',
		developerName: 'Second',
		canEdit: true,
		onRestore: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof PageVersionList>;

export const Default: Story = {};
