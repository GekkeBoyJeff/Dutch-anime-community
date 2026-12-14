// Storybook stories for AnimeRow: Attack on Titan in the library's list, with its cover, title and facts, the labels
// that it has its three hints and that one of them is too long to keep, and an arrow (Default). The row draws its own
// list item.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { ATTACK_ON_TITAN } from '@/materials/dashboard/pictionary/AnimeStack/AnimeStack.stories';

import AnimeRow from './AnimeRow';

const meta: Meta<typeof AnimeRow> = {
	title: 'Dashboard/Pictionary/AnimeRow',
	component: AnimeRow,
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		column: 6,
		docs: {
			description: {
				component: 'One anime in the list of the library of Anime Pictionary: its cover, its title and facts, its labels (how far its hints are; under the facts on a phone, at the end of the row from a tablet), and an arrow; pressing it opens the anime.',
			},
		},
	},
	args: {
		anime: ATTACK_ON_TITAN,
		tags: [
			{
				value: '3 hints',
				tone: 'good',
				icon: 'check',
			},
			{
				value: 'Hint te lang',
				tone: 'yellow',
				icon: 'warning',
			},
		],
		onChoose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof AnimeRow>;

export const Default: Story = {};
