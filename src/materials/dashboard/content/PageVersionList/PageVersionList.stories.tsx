// Storybook stories for PageVersionList: "Versies" of the page "Over DAC", with the draft of now on top and the two
// versions that were live under it, each with "Terugzetten" (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { HEADER_BLOCK, LIVE_BLOCKS } from '@/materials/dashboard/content/BlockList/BlockList.stories';
import { PAGE_CHANGES } from '@/materials/dashboard/content/PageDiff/PageDiff.stories';
import { PAGE_SETTINGS } from '@/materials/dashboard/content/PageSettingsPanel/PageSettingsPanel.stories';

import PageVersionList from './PageVersionList';

const meta: Meta<typeof PageVersionList> = {
	title: 'Dashboard/Content/PageVersionList',
	component: PageVersionList,
	parameters: {
		layout: 'padded',
		column: 4,
		docs: {
			description: {
				component: '"Versies" in the page editor: who changed the page, when, and who approved it, newest first on a line, each with what it changed and a way to put a version that was live back.',
			},
		},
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
