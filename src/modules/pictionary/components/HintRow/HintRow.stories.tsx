// Storybook stories for HintRow: a hint still closed, which a tap opens (Default), and the hint the player draws, open
// in yellow with its kind and "Je tekent" (Drawn). Without its tag (in the controls) it is open but not drawn, as the
// preview beside an anime's hints shows the first.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { ANIME_HINTS } from '@/modules/pictionary/pictionaryStoryData';

import HintRow from './HintRow';

const meta: Meta<typeof HintRow> = {
	title: 'Dashboard/Pictionary/HintRow',
	component: HintRow,
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		column: 4,
		docs: {
			description: {
				component: 'One of an anime\'s hints in Anime Pictionary as a row: its number, then closed "Hint n · Tik om te openen" with an eye, which a tap opens, or open its kind with the kind\'s icon and its words, in yellow with what it is to the drawer once it is drawn ("Je tekent", "Erbij"). Closed and open it is as high, so nothing moves when a hint opens.',
			},
		},
	},
	args: {
		hint: null,
		number: 1,
		onOpen: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof HintRow>;

export const Default: Story = {};

export const Drawn: Story = {
	args: {
		hint: ANIME_HINTS[1] ?? null,
		number: 2,
		tag: 'Je tekent',
	},
};
