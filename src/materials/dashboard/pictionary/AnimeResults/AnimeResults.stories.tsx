// Storybook stories for AnimeResults: what "aot" finds among the series, Attack on Titan, as the row Enter opens
// (Default), and a search for a film among the series, with the line that says Your Name. is a film and the button that
// shows the films (OtherKind).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { ATTACK_ON_TITAN, YOUR_NAME } from '@/materials/dashboard/pictionary/AnimeStack/AnimeStack.stories';

import AnimeResults from './AnimeResults';

const meta: Meta<typeof AnimeResults> = {
	title: 'Dashboard/Pictionary/AnimeResults',
	component: AnimeResults,
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		column: 7,
		docs: {
			description: {
				component: 'The anime found for what a player typed, best first, a row each with its cover; Enter opens the first. When the anime they mean is of another kind, a line above says so with a button to look there, and when nothing is found it says what to try.',
			},
		},
	},
	args: {
		text: 'aot',
		items: [ATTACK_ON_TITAN],
		otherKindAnime: null,
		typeBucket: 'series',
		onChoose: fn(),
		onKindChange: fn(),
		onClear: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof AnimeResults>;

export const Default: Story = {};

export const OtherKind: Story = {
	args: {
		text: 'your name',
		items: [],
		otherKindAnime: YOUR_NAME,
	},
};
