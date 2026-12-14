// Storybook stories for HintEditor: the three saved hints of Attack on Titan, the last one written before the six-word
// rule, so it shows how many words it has too many (Default), and One Piece, which has no hints yet (NewAnime).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import type { AnimeHint } from '@/data/pictionary/animeHints';
import { ATTACK_ON_TITAN, ONE_PIECE } from '@/materials/dashboard/pictionary/AnimeStack/AnimeStack.stories';

import HintEditor from './HintEditor';

// The hand-written hints of the four series of the stack, by MAL id, as the column pictionary_anime.hints holds them.
// The third of Attack on Titan has more than six words, as a hint written before that rule may.
export const PICTIONARY_HINTS: Record<string, AnimeHint[]> = {
	16498: [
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
			text: 'Mikasa met haar rode sjaal om haar nek',
		},
	],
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

const meta: Meta<typeof HintEditor> = {
	title: 'Dashboard/Pictionary/HintEditor',
	component: HintEditor,
	// Shared data, not a story: the library, a round and the game's page use the same hints.
	excludeStories: ['PICTIONARY_HINTS'],
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		docs: {
			description: {
				component: 'The dialog in which someone at the stand writes the hints of one anime: one to three, each a kind and at most six words, with the words counted as they are typed. It saves once every hint has a kind and keeps the rules; a text written before the six-word rule shows what is too long. The page saves.',
			},
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
	args: {
		open: true,
		anime: ATTACK_ON_TITAN,
		hints: PICTIONARY_HINTS[ATTACK_ON_TITAN.mal_id] ?? null,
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
		hints: null,
	},
};
