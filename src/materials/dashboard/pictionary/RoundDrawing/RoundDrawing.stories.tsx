// Storybook stories for RoundDrawing: a round drawn on paper, the time at its start, hint 2 drawn now and the hints
// closed until "Toon hints" (Default); a round drawn on this screen, with the canvas and the hints beside it
// (OnScreen); and a round whose time is up, with the dialog that gives extra time or ends it (TimeUp). Mock Service
// Worker answers the wiki's search for more pictures of the hint drawn now, which would otherwise reach Fandom.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import { EMPTY_DRAWING } from '@/lib/pictionary/renderDrawing';
import { ATTACK_ON_TITAN } from '@/materials/dashboard/pictionary/AnimeStack/AnimeStack.stories';
import { STORY_DRAWING } from '@/materials/dashboard/pictionary/DrawingView/DrawingView.stories';
import { FANDOM_WIKI_SEARCH, STORY_WIKI, WIKI_SEARCH_ANSWER } from '@/materials/dashboard/pictionary/HintEditor/HintEditor.stories';
import { ANIME_HINTS } from '@/materials/dashboard/pictionary/HintTile/HintTile.stories';

import RoundDrawing from './RoundDrawing';

// The round starts at noon; the clock is read at that moment, with the whole minute left, or a minute later, when the
// time is up.
const ROUND_START = Date.parse('2026-01-01T12:00:00Z');

const meta: Meta<typeof RoundDrawing> = {
	title: 'Dashboard/Pictionary/RoundDrawing',
	component: RoundDrawing,
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		msw: [
			http.get(FANDOM_WIKI_SEARCH, () => HttpResponse.json(WIKI_SEARCH_ANSWER)),
		],
		docs: {
			description: {
				component: 'The round itself in Anime Pictionary: "Geraden!" on top to end it, beside the time left when the player draws on paper (on this screen the clock is in the bar), and below it the hints, large when the player draws on paper and small beside the canvas when they draw on this screen. The hints start closed, so the audience cannot read what is being drawn.',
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
		round: {
			malId: ATTACK_ON_TITAN.mal_id,
			drawnHints: [1],
			startedAt: ROUND_START,
			extraSeconds: 0,
			hasNoLimit: false,
		},
		wiki: STORY_WIKI,
		roundSeconds: 60,
		now: ROUND_START,
		drawingPlace: 'paper',
		drawing: EMPTY_DRAWING,
		onDrawingChange: fn(),
		onRoundChange: fn(),
		onEnd: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof RoundDrawing>;

export const Default: Story = {};

export const OnScreen: Story = {
	args: {
		drawingPlace: 'screen',
		drawing: STORY_DRAWING,
	},
};

export const TimeUp: Story = {
	args: {
		now: ROUND_START + 60 * 1000,
	},
};
