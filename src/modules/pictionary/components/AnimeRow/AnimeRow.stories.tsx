// Storybook stories for AnimeRow: Attack on Titan in the library's list, a link to the page of its hints, with its
// cover, title and facts, the labels that it has its three hints and that one of them is too long to keep, and an arrow
// (Default). With `isEnterTarget` (in the controls) it stands out in yellow with the Enter key, as the first row under
// the field that names an anime, where `onChoose` makes it a button. The row draws its own list item.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { buildAnimeHintsUrl } from '@/lib/urls/buildPictionaryUrls';
import { ATTACK_ON_TITAN } from '@/modules/pictionary/components/AnimeStack/AnimeStack.stories';

import AnimeRow from './AnimeRow';

const meta: Meta<typeof AnimeRow> = {
	title: 'Dashboard/Pictionary/AnimeRow',
	component: AnimeRow,
	parameters: {
		// Known: shown without the list it stands in (listitem).
		a11y: { test: 'todo' },
		layout: 'padded',
		fullScreenTool: true,
		column: 6,
		docs: {
			description: {
				component: 'One anime in a list to choose from in Anime Pictionary, in the library or under the field that names an anime: its cover, its title and facts, its labels (how far its hints are; under the facts on a phone, at the end of the row from a tablet), and an arrow; pressing it opens the anime\'s page (with `url`, a link) or chooses the anime (with `onChoose`, a button). The row that Enter chooses stands out and shows the Enter key instead of the arrow.',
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
		isEnterTarget: false,
		url: buildAnimeHintsUrl(ATTACK_ON_TITAN.mal_id, new URLSearchParams()),
	},
};

export default meta;

type Story = StoryObj<typeof AnimeRow>;

export const Default: Story = {};
