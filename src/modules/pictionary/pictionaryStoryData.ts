import type { TodayDrawing } from '@/modules/pictionary/components/TodayDrawings/TodayDrawings';
import type { CatalogAnime } from '@/modules/pictionary/data/animeCatalog';
import type { AnimeHint } from '@/modules/pictionary/data/animeHints';
import type { EndedRound } from '@/modules/pictionary/data/todayRounds';
import { getDisplayTitle } from '@/modules/pictionary/lib/readAnimeCatalog';
import type { PictionaryDrawing } from '@/modules/pictionary/lib/renderDrawing';
import type { PictionaryRound } from '@/modules/pictionary/lib/savedRound';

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
// hand-picked hints, so they are the stack of AnimeStack; the other stories of Anime Pictionary show the same anime.
export const PICTIONARY_ANIME: CatalogAnime[] = [
	ATTACK_ON_TITAN,
	SPY_FAMILY,
	HAIKYU,
	FRIEREN,
	ONE_PIECE,
	YOUR_NAME,
];

// A face drawn on a canvas three wide by four high: its outline, two eyes as dots and a smile. A point is [x, y] as
// fractions of the canvas width, so the drawing keeps its shape at any size.
export const STORY_DRAWING: PictionaryDrawing = {
	aspect: 4 / 3,
	steps: [
		{
			color: '#1f1620',
			width: 0.012,
			points: [
				0.75, 0.6,
				0.716, 0.75,
				0.625, 0.86,
				0.5, 0.9,
				0.375, 0.86,
				0.284, 0.75,
				0.25, 0.6,
				0.284, 0.45,
				0.375, 0.34,
				0.5, 0.3,
				0.625, 0.34,
				0.716, 0.45,
				0.75, 0.6,
			],
		},
		{
			color: '#1f1620',
			width: 0.024,
			points: [
				0.42, 0.54,
			],
		},
		{
			color: '#1f1620',
			width: 0.024,
			points: [
				0.58, 0.54,
			],
		},
		{
			color: '#b8372e',
			width: 0.012,
			points: [
				0.4, 0.68,
				0.45, 0.73,
				0.5, 0.75,
				0.55, 0.73,
				0.6, 0.68,
			],
		},
	],
	live: null,
};

// The three hints of Attack on Titan: a place, an object and a character.
export const ANIME_HINTS: AnimeHint[] = [
	{
		kind: 'place',
		text: 'De muren rond de stad',
	},
	{
		kind: 'object',
		text: 'Het 3D-manoeuvreertuig',
	},
	{
		kind: 'character',
		text: 'Mikasa met haar rode sjaal',
	},
];

// The hand-written hints of the four series of the stack, by MAL id, as the column pictionary_anime.hints holds them.
export const PICTIONARY_HINTS: Record<string, AnimeHint[]> = {
	16498: ANIME_HINTS,
	50265: [
		{
			kind: 'character',
			text: 'Anya met haar pinda’s',
		},
		{
			kind: 'object',
			text: 'Het pistool van Loid',
		},
		{
			kind: 'creature',
			text: 'Bond, de grote witte hond',
		},
	],
	20583: [
		{
			kind: 'object',
			text: 'Een volleybal',
		},
		{
			kind: 'moment',
			text: 'Een smash over het net',
		},
		{
			kind: 'creature',
			text: 'Een kraai',
		},
	],
	52991: [
		{
			kind: 'object',
			text: 'Een toverstaf',
		},
		{
			kind: 'creature',
			text: 'Een mimic-kist',
		},
		{
			kind: 'power',
			text: 'Een spreuk die bloemen laat bloeien',
		},
	],
};

// The round of the stories: Attack on Titan, chosen from the stack, before a hint is opened and its time starts.
export const STORY_ROUND: PictionaryRound = {
	isOwnIdea: false,
	malId: ATTACK_ON_TITAN.mal_id,
	drawnHints: [],
	number: null,
	startedAt: null,
	extraSeconds: 0,
	hasNoLimit: false,
};

// How that round ended, as round 12 of Saturday 7 March 2099: guessed in 0:42 with its second hint drawn. The last
// screen, the "Publieksscherm" and the stamp show it.
export const STORY_ENDED_ROUND: EndedRound = {
	number: 12,
	isOwnIdea: false,
	malId: ATTACK_ON_TITAN.mal_id,
	title: getDisplayTitle(ATTACK_ON_TITAN),
	picture: ATTACK_ON_TITAN.picture,
	drawnHints: [1],
	guessedAfterSeconds: 42,
	drawnSeconds: 42,
	isTimeUp: false,
	endedAt: new Date('2099-03-07T13:00:42Z'),
};

// The event in DAC's stamp of that round.
export const STORY_EVENT_NAME = 'Story Con';

// A drawing as the game keeps it, on its white paper in the shape 4 by 3, with lines in ink: as a data address, the way
// a picture made in the browser is shown.
const toDrawingUrl = (viewBox: string, lines: string): string => {
	const [left, top] = viewBox.split(' ');
	const drawing = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"><rect x="${left}" y="${top}" width="100%" height="100%" fill="#ffffff"/><g fill="none" stroke="#1f1620" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">${lines}</g></svg>`;

	return `data:image/svg+xml,${encodeURIComponent(drawing)}`;
};

// Four rounds of today, the last one first; the stories of the chooser show them too.
export const TODAY_DRAWINGS: TodayDrawing[] = [
	{
		number: 4,
		title: 'Jujutsu Kaisen',
		guessedAfterSeconds: 48,
		media: {
			src: toDrawingUrl('300 90 560 420', '<path d="M470 300 Q468 410 580 432 Q692 410 690 300"/><path d="M462 268 Q470 214 520 200 L508 160 L548 190 L560 140 L586 188 L616 150 L620 196 L664 176 L650 220 Q694 240 698 280"/><path d="M456 262 Q580 236 704 262 L700 318 Q580 296 460 320 Z" fill="#1f1620" fill-opacity=".9"/><path d="M704 270 Q740 280 752 312 M704 290 Q730 300 738 330"/><path d="M548 392 Q580 404 612 392"/>'),
			alt: '',
		},
	},
	{
		number: 3,
		title: 'One Piece',
		guessedAfterSeconds: 21,
		media: {
			src: toDrawingUrl('0 0 400 300', '<path d="M60 196c0-14 64-26 140-26s140 12 140 26-64 26-140 26S60 210 60 196z"/><path d="M118 180c0-58 36-92 82-92s82 34 82 92"/><path d="M120 158c50-12 110-12 160 0" stroke="#a9573f" stroke-width="16"/>'),
			alt: '',
		},
	},
	{
		number: 2,
		title: 'Pokémon',
		guessedAfterSeconds: 9,
		media: {
			src: toDrawingUrl('0 0 400 300', '<circle cx="200" cy="150" r="104"/><path d="M96 150h208"/><circle cx="200" cy="150" r="26" fill="#ffffff"/><path d="M104 120a104 104 0 0 1 192 0" stroke="#a9573f" stroke-width="14"/>'),
			alt: '',
		},
	},
	{
		number: 1,
		title: 'Death Note',
		guessedAfterSeconds: null,
		media: {
			src: toDrawingUrl('0 0 400 300', '<rect x="128" y="46" width="150" height="206" rx="8"/><path d="M128 70h-12M128 110h-12M128 150h-12M128 190h-12M128 230h-12"/><path d="M160 104h86M160 132h60"/>'),
			alt: '',
		},
	},
];
