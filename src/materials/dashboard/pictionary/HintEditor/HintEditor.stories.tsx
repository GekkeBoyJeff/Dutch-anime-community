// Storybook stories for HintEditor: the three saved hints of Attack on Titan with its wiki, where the first hint has
// three pictures found on Danbooru and the wiki's search for it finds two more (Default), and One Piece, which has no
// hints and no wiki yet (NewAnime). Mock Service Worker answers the search of every Fandom wiki, also one typed into the
// field, which would otherwise reach Fandom.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import type { AnimeCharactersFile } from '@/data/pictionary/animeCatalog';
import type { AnimeHintEntry } from '@/data/pictionary/animeHints';
import { getCharacters } from '@/lib/pictionary/readAnimeCatalog';
import { ATTACK_ON_TITAN, ONE_PIECE } from '@/materials/dashboard/pictionary/AnimeStack/AnimeStack.stories';

import HintEditor from './HintEditor';

// A made-up Fandom wiki for the stories.
export const STORY_WIKI = 'pictionary-story.fandom.com';

// The search API of every wiki on fandom.com (the address without its query), so a story answers the made-up wiki and
// any other wiki typed into the editor, and nothing reaches Fandom.
export const FANDOM_WIKI_SEARCH = /^https:\/\/[a-z0-9.-]+\.fandom\.com\/api\.php$/;

// What the wiki's search API answers: the pages found, each with its place in the results and its main picture; a page
// without a picture is left out by the game.
export const WIKI_SEARCH_ANSWER = {
	query: {
		pages: {
			101: {
				index: 1,
				thumbnail: {
					source: '/media/demo-photo.jpg',
				},
			},
			102: {
				index: 2,
				thumbnail: {
					source: '/media/demo.png',
				},
			},
			103: {
				index: 3,
			},
		},
	},
};

// The characters file as `npm run pictionary` writes it, with Attack on Titan's characters: each portrait is a picture
// Storybook serves, so the folder is its own /media/.
export const STORY_CHARACTERS_FILE: AnimeCharactersFile = {
	image_base: '/media/',
	data: {
		16498: [
			[
				'Eren Yeager',
				'demo-avatar.jpg',
			],
			[
				'Mikasa Ackerman',
				'demo-photo.jpg',
			],
			[
				'Armin Arlert',
				'demo.png',
			],
		],
	},
};

// The hand-picked hints of the four series of the stack, by MAL id, as the column pictionary_anime.hints holds them:
// a picture (from Danbooru, from the wiki or uploaded in the library) or a character's portrait, and for the first hint
// other pictures found on Danbooru, each a picture Storybook serves.
export const PICTIONARY_HINT_ENTRIES: Record<string, AnimeHintEntry[]> = {
	16498: [
		{
			text: 'De muren rond de stad',
			search: 'The walls',
			picture: '/media/demo-photo.jpg',
			pictures: [
				'/media/dac-stand.webp',
				'/media/dac-meetup.webp',
				'/media/spelletjesmiddag.webp',
			],
		},
		{
			text: 'Het 3D-manoeuvreertuig',
			search: 'Vertical maneuvering equipment',
			picture: '/media/demo.png',
		},
		{
			text: 'Eren',
			search: 'Eren Yeager',
			portrait: {
				name: 'Eren Yeager',
				file: 'demo-avatar.jpg',
			},
		},
	],
	50265: [
		{
			text: 'Een pinda',
			search: 'A peanut',
			picture: '/media/demo.png',
		},
		{
			text: 'Anya’s haarspelden',
			search: 'Anya hair clips',
			picture: '/media/demo-photo.jpg',
		},
		{
			text: 'Een geheim agent',
			search: 'Spy',
			picture: '/media/demo.png',
		},
	],
	20583: [
		{
			text: 'Een volleybal',
			search: 'A volleyball',
			picture: '/media/demo.png',
		},
		{
			text: 'Het net',
			search: 'The net',
			picture: '/media/demo-photo.jpg',
		},
		{
			text: 'Een kraai',
			search: 'A crow',
			picture: '/media/demo.png',
		},
	],
	52991: [
		{
			text: 'Een toverstaf',
			search: 'A magic staff',
			picture: '/media/demo-photo.jpg',
		},
		{
			text: 'Een mimic-kist',
			search: 'A mimic chest',
			picture: '/media/demo.png',
		},
		{
			text: 'Een bloemenveld',
			search: 'A field of flowers',
			picture: '/media/demo-photo.jpg',
		},
	],
};

const meta: Meta<typeof HintEditor> = {
	title: 'Dashboard/Pictionary/HintEditor',
	component: HintEditor,
	// Shared data, not stories: the library, a round and the game's page use the same hints and wiki.
	excludeStories: [
		'STORY_WIKI',
		'FANDOM_WIKI_SEARCH',
		'WIKI_SEARCH_ANSWER',
		'STORY_CHARACTERS_FILE',
		'PICTIONARY_HINT_ENTRIES',
	],
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		msw: [
			http.get(FANDOM_WIKI_SEARCH, () => HttpResponse.json(WIKI_SEARCH_ANSWER)),
		],
		docs: {
			description: {
				component: 'The dialog in which someone at the stand writes the hints of one anime: its Fandom wiki, if it has one, and per hint the Dutch text the screen shows, the English words the wiki is searched with, and a picture found on Danbooru, one from the wiki, one uploaded, or a character\'s portrait. It saves only when all three hints are complete; the page uploads and saves.',
			},
			story: {
				inline: false,
				height: '48rem',
			},
		},
	},
	args: {
		open: true,
		anime: ATTACK_ON_TITAN,
		entries: PICTIONARY_HINT_ENTRIES[ATTACK_ON_TITAN.mal_id] ?? null,
		wiki: STORY_WIKI,
		characters: getCharacters(STORY_CHARACTERS_FILE, ATTACK_ON_TITAN.mal_id),
		imageBase: STORY_CHARACTERS_FILE.image_base,
		isPending: false,
		onConfirm: fn(),
		onClose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof HintEditor>;

export const Default: Story = {};

export const NewAnime: Story = {
	args: {
		anime: ONE_PIECE,
		entries: null,
		wiki: null,
		characters: [],
	},
};
