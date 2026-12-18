// Storybook stories for AnimeStack: four series with Attack on Titan on top, two tilted behind it and one waiting out of
// sight, with ↶ and → beside it and "Deze teken ik" under it (Default). The cards are not swapped by the story: a card
// thrown away flies off and comes back on top, because the stack's items stay the same. Without items (in the controls)
// it shows the empty card of a stack that is still shuffled.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import type { CatalogAnime } from '@/modules/pictionary/data/animeCatalog';

import AnimeStack from './AnimeStack';

// Anime as the catalog file holds them. Every cover is a picture Storybook serves, so no cover is asked from AniList.
export const ATTACK_ON_TITAN: CatalogAnime = {
	mal_id: 16498,
	title: 'Shingeki no Kyojin',
	title_english: 'Attack on Titan',
	synonyms: [
		'AoT',
		'SnK',
	],
	type: 'TV',
	episodes: 25,
	status: 'FINISHED',
	year: 2013,
	season: 'SPRING',
	picture: '/media/demo.png',
	color: '#e4a15d',
	genres: [
		'Action',
		'Drama',
		'Fantasy',
		'Mystery',
	],
	popularity: 1100000,
	prequel: null,
};

const SPY_FAMILY: CatalogAnime = {
	mal_id: 50265,
	title: 'Spy x Family',
	title_english: 'SPY x FAMILY',
	synonyms: [],
	type: 'TV',
	episodes: 12,
	status: 'FINISHED',
	year: 2022,
	season: 'SPRING',
	picture: '/media/demo-photo.jpg',
	color: '#e4c3a1',
	genres: [
		'Action',
		'Comedy',
		'Slice of Life',
	],
	popularity: 800000,
	prequel: null,
};

const HAIKYU: CatalogAnime = {
	mal_id: 20583,
	title: 'Haikyuu!!',
	title_english: 'Haikyu!!',
	synonyms: [],
	type: 'TV',
	episodes: 25,
	status: 'FINISHED',
	year: 2014,
	season: 'SPRING',
	picture: '/media/demo.png',
	color: '#f1a43a',
	genres: [
		'Comedy',
		'Drama',
		'Sports',
	],
	popularity: 750000,
	prequel: null,
};

const FRIEREN: CatalogAnime = {
	mal_id: 52991,
	title: 'Sousou no Frieren',
	title_english: 'Frieren: Beyond Journey’s End',
	synonyms: ['Frieren'],
	type: 'TV',
	episodes: 28,
	status: 'FINISHED',
	year: 2023,
	season: 'FALL',
	picture: '/media/demo-photo.jpg',
	color: '#a1c4e4',
	genres: [
		'Adventure',
		'Drama',
		'Fantasy',
	],
	popularity: 600000,
	prequel: null,
};

// A series without hand-picked hints yet: the stack leaves it out, the library lists it.
export const ONE_PIECE: CatalogAnime = {
	mal_id: 21,
	title: 'One Piece',
	title_english: 'ONE PIECE',
	synonyms: ['OP'],
	type: 'TV',
	episodes: null,
	status: 'ONGOING',
	year: 1999,
	season: 'FALL',
	picture: '/media/demo.png',
	color: '#e47850',
	genres: [
		'Action',
		'Adventure',
		'Comedy',
		'Fantasy',
	],
	popularity: 550000,
	prequel: null,
};

// A film: the search finds it under "Films", not under "Series".
export const YOUR_NAME: CatalogAnime = {
	mal_id: 32281,
	title: 'Kimi no Na wa.',
	title_english: 'Your Name.',
	synonyms: [],
	type: 'MOVIE',
	episodes: 1,
	status: 'FINISHED',
	year: 2016,
	season: 'SUMMER',
	picture: '/media/demo-photo.jpg',
	color: '#5d8be4',
	genres: [
		'Drama',
		'Romance',
		'Supernatural',
	],
	popularity: 520000,
	prequel: null,
};

// The anime of the stories, the best known first, as the catalog orders them. The first four are series with
// hand-picked hints, so they are the stack; the other stories of Anime Pictionary show the same anime.
export const PICTIONARY_ANIME: CatalogAnime[] = [
	ATTACK_ON_TITAN,
	SPY_FAMILY,
	HAIKYU,
	FRIEREN,
	ONE_PIECE,
	YOUR_NAME,
];

const meta: Meta<typeof AnimeStack> = {
	title: 'Dashboard/Pictionary/AnimeStack',
	component: AnimeStack,
	// Shared data, not stories: the other stories of Anime Pictionary show the same anime.
	excludeStories: [
		'ATTACK_ON_TITAN',
		'ONE_PIECE',
		'YOUR_NAME',
		'PICTIONARY_ANIME',
	],
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		docs: {
			description: {
				component: 'The stack of anime a player chooses from: the card on top, which a finger or a mouse throws left for another or right to draw it, and the next two tilted behind it; beside it ↶ for the card before and → for another (on a phone beside "Deze teken ik" under it). The arrow keys and a presentation clicker go back and forth, and Enter chooses. While the anime are still shuffled it holds an empty card of the same size, and its buttons wait.',
			},
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
	args: {
		items: PICTIONARY_ANIME.slice(0, 4),
		canGoBack: false,
		onNext: fn(),
		onPrevious: fn(),
		onChoose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof AnimeStack>;

export const Default: Story = {};
