// Storybook stories for AnimeRow: Attack on Titan as a row to choose, with its cover, title, facts and an arrow
// (Default). The row draws its own list item, as the search results and the library list it.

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
				component: 'One anime in a list to choose from, in the search results or the library of Anime Pictionary: its cover, its title and facts, and an arrow. The row that Enter opens stands out and shows the Enter key instead of the arrow.',
			},
		},
	},
	args: {
		anime: ATTACK_ON_TITAN,
		isEnterTarget: false,
		onChoose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof AnimeRow>;

export const Default: Story = {};
