// Storybook stories for RoundResult: a round drawn on paper and guessed in 0:42, with the anime's cover, hint 2 marked as
// drawn and Story Con in the stamp (Default), and a round drawn on this screen that nobody guessed, with the drawing in
// the place of the cover and "Tekening bewaren" (DrawnOnScreen). The story only reports a save; it downloads nothing.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import type { RoundAnswer } from '@/lib/pictionary/formatRoundOutcome';
import { getDisplayTitle } from '@/lib/pictionary/readAnimeCatalog';
import { ATTACK_ON_TITAN } from '@/materials/dashboard/pictionary/AnimeStack/AnimeStack.stories';
import { STORY_DRAWING } from '@/materials/dashboard/pictionary/DrawingView/DrawingView.stories';
import { ANIME_HINTS } from '@/materials/dashboard/pictionary/HintTile/HintTile.stories';

import RoundResult from './RoundResult';

// How the round of the stories ended: Attack on Titan, guessed in 0:42 at Story Con. The "Publieksscherm" and the stamp
// show the same answer.
export const STORY_ROUND_ANSWER: RoundAnswer = {
	title: getDisplayTitle(ATTACK_ON_TITAN),
	guessedAfterSeconds: 42,
	eventName: 'Story Con',
	day: 'Zaterdag 7 maart 2099',
};

const meta: Meta<typeof RoundResult> = {
	title: 'Dashboard/Pictionary/RoundResult',
	component: RoundResult,
	// STORY_ROUND_ANSWER is shared data, not a story.
	excludeStories: ['STORY_ROUND_ANSWER'],
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		docs: {
			description: {
				component: 'The end of a round of Anime Pictionary, for everyone to see: the drawing (when it was drawn on this screen) or the anime\'s cover, with Amelia waving; whether it was guessed and how fast, which anime it was, the hints with the drawn ones marked, and DAC\'s stamp with the event and the day.',
			},
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
	args: {
		anime: ATTACK_ON_TITAN,
		hints: ANIME_HINTS,
		drawnHints: [1],
		answer: STORY_ROUND_ANSWER,
		drawing: null,
		onSave: fn(),
		onNext: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof RoundResult>;

export const Default: Story = {};

export const DrawnOnScreen: Story = {
	args: {
		drawnHints: [
			1,
			2,
		],
		answer: {
			...STORY_ROUND_ANSWER,
			guessedAfterSeconds: null,
		},
		drawing: STORY_DRAWING,
	},
};
