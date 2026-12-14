// Storybook stories for AnimeLibraryPoster: One Piece in the library's grid, at its place on AniList, with one of its
// three hints, which is too long to keep (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { buildAnimeHintsUrl } from '@/lib/pictionary/buildPictionaryUrls';
import { ONE_PIECE } from '@/materials/dashboard/pictionary/AnimeStack/AnimeStack.stories';

import AnimeLibraryPoster from './AnimeLibraryPoster';

const meta: Meta<typeof AnimeLibraryPoster> = {
	title: 'Dashboard/Pictionary/AnimeLibraryPoster',
	component: AnimeLibraryPoster,
	parameters: {
		layout: 'padded',
		column: 3,
		docs: {
			description: {
				component: 'One anime in the grid of the library of Anime Pictionary: its cover with its place on AniList, its title, three dots that count its own hints, and its labels; it is a link to the page of the anime\'s hints.',
			},
		},
	},
	args: {
		anime: ONE_PIECE,
		rank: 14,
		hintCount: 1,
		tags: [
			{
				value: 'Hint te lang',
				tone: 'yellow',
				icon: 'warning',
			},
		],
		url: buildAnimeHintsUrl(ONE_PIECE.mal_id, new URLSearchParams()),
	},
};

export default meta;

type Story = StoryObj<typeof AnimeLibraryPoster>;

export const Default: Story = {};
