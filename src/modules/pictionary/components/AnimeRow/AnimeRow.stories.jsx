import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { buildAnimeHintsUrl } from '@/lib/urls/buildPictionaryUrls';
import { ATTACK_ON_TITAN } from '@/modules/pictionary/pictionaryStoryData';

import AnimeRow from './AnimeRow';

const meta: Meta<typeof AnimeRow> = {
	title: 'Dashboard/Pictionary/AnimeRow',
	component: AnimeRow,
	parameters: {
		// Known: shown without the list it stands in (listitem).
		a11y: { test: 'todo' },
		fullScreenTool: true,
		column: 6,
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
		isEnterTarget: false,
		url: buildAnimeHintsUrl(ATTACK_ON_TITAN.mal_id, new URLSearchParams()),
	},
};

export default meta;

type Story = StoryObj<typeof AnimeRow>;

export const Default: Story = {};
