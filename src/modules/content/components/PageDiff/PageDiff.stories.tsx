// Storybook stories for PageDiff: what a draft of "Over DAC" changes against the live page, a new title in "Tekst met
// beeld" and the block "Vragen" added, with the block names as links to the blocks (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import type { PageChange } from '@/modules/content/lib/pageChanges';

import PageDiff from './PageDiff';

// The changes as findVersionChanges gives them for the draft of BlockList's stories against the live page.
export const PAGE_CHANGES: PageChange[] = [
	{
		key: 'community:heading.title',
		blockId: 'community',
		blockLabel: 'Tekst met beeld',
		blockTitle: 'Anime is leuker samen.',
		kind: 'changed',
		field: 'Kop: titel',
		before: 'Anime is leuker met z’n allen.',
		after: 'Anime is leuker samen.',
	},
	{
		key: 'vragen:added',
		blockId: 'vragen',
		blockLabel: 'Vragen',
		blockTitle: 'Vragen.',
		kind: 'added',
		after: 'Erbij, na Tekst met beeld',
	},
];

const meta: Meta<typeof PageDiff> = {
	title: 'Dashboard/Content/PageDiff',
	component: PageDiff,
	excludeStories: ['PAGE_CHANGES'],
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
