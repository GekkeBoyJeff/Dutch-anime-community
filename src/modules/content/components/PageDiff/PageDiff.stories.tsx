// Storybook stories for PageDiff: what a draft of "Over DAC" changes against the live page, a new title in "Tekst met
// beeld" and the block "Vragen" added, with the block names as links to the blocks (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { PAGE_CHANGES } from '@/modules/content/contentStoryData';

import PageDiff from './PageDiff';

const meta: Meta<typeof PageDiff> = {
	title: 'Dashboard/Content/PageDiff',
	component: PageDiff,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'What one version of a page changes against another, block by block, in words an editor reads without knowing code: what happened to each block, and for a field what it was and what it is now.',
			},
		},
	},
	args: {
		items: PAGE_CHANGES,
		onGoTo: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof PageDiff>;

export const Default: Story = {};
