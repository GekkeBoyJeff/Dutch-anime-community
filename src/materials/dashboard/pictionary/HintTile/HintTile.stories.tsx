// Storybook stories for HintTile: one of the three hints to pick from at the start of a round (Default), the hint drawn
// now, large, with two more pictures to browse (Current), a hint beside it with "Teken erbij" (Extra), and a hint drawn
// before as a compact row beside the canvas (Row).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { buildHints } from '@/lib/pictionary/buildHints';
import { ATTACK_ON_TITAN } from '@/materials/dashboard/pictionary/AnimeStack/AnimeStack.stories';
import { PICTIONARY_HINT_ENTRIES, STORY_CHARACTERS_FILE } from '@/materials/dashboard/pictionary/HintEditor/HintEditor.stories';

import HintTile from './HintTile';
import type { PictionaryHint } from './HintTile';

// The three hints of Attack on Titan as buildHints makes them from its hand-picked hints: two pictures and a
// character's portrait, each a picture Storybook serves.
export const ANIME_HINTS: PictionaryHint[] = buildHints(
	ATTACK_ON_TITAN,
	STORY_CHARACTERS_FILE,
	PICTIONARY_HINT_ENTRIES[ATTACK_ON_TITAN.mal_id] ?? null,
).hints;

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
				component: 'One of an anime\'s three hints in Anime Pictionary: its number, a picture of what to draw, and the words. Closed (without a hint) it shows only its number on stripes, so the audience cannot read it from the screen. The hint drawn now also shows more pictures from the anime\'s wiki, to browse.',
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
		pictures: [
			'/media/demo-photo.jpg',
			'/media/demo-avatar.jpg',
		],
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
