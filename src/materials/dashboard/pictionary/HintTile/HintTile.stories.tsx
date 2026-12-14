// Storybook stories for HintTile: one of the three hints to pick from at the start of a round (Default), the hint drawn
// now, large (Current), a hint beside it with "Teken erbij" (Extra), and a hint drawn before as a compact row beside the
// canvas (Row).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import type { AnimeHint } from '@/data/pictionary/animeHints';
import { ATTACK_ON_TITAN } from '@/materials/dashboard/pictionary/AnimeStack/AnimeStack.stories';
import { PICTIONARY_HINTS } from '@/materials/dashboard/pictionary/HintEditor/HintEditor.stories';

import HintTile from './HintTile';

// The three hints of Attack on Titan: a place, an object and a character.
export const ANIME_HINTS: AnimeHint[] = PICTIONARY_HINTS[ATTACK_ON_TITAN.mal_id] ?? [];

const meta: Meta<typeof HintTile> = {
	title: 'Dashboard/Pictionary/HintTile',
	component: HintTile,
	// ANIME_HINTS is shared data, not a story: a round's stories show the same hints.
	excludeStories: ['ANIME_HINTS'],
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		column: 4,
		docs: {
			description: {
				component: 'One of an anime\'s three hints in Anime Pictionary: its number, its kind with the kind\'s icon, and the words to draw. Closed (without a hint) it shows only its number on stripes, so the audience cannot read it from the screen.',
			},
		},
	},
	args: {
		hint: ANIME_HINTS[0] ?? null,
		number: 1,
		variant: 'choice',
		isChosen: false,
		onSelect: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof HintTile>;

export const Default: Story = {};

export const Current: Story = {
	parameters: {
		column: 7,
	},
	args: {
		hint: ANIME_HINTS[1] ?? null,
		number: 2,
		variant: 'current',
		isChosen: true,
		onSelect: undefined,
	},
};

export const Extra: Story = {
	parameters: {
		column: 5,
	},
	args: {
		hint: ANIME_HINTS[2] ?? null,
		number: 3,
		variant: 'extra',
		onSelect: undefined,
		action: {
			value: 'Teken erbij',
			onClick: fn(),
		},
	},
};

export const Row: Story = {
	args: {
		number: 1,
		variant: 'row',
		onSelect: undefined,
		status: 'Getekend',
	},
};
