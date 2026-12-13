// Storybook stories for CompactHints: the hints over the canvas on a tablet or a phone, with hint 2 drawn now, hint 1
// drawn before with a check and hint 3 to draw as well (Default). The search button is a link to Google Images, which
// opens only when pressed.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { getImageSearchUrl } from '@/lib/pictionary/getImageSearchUrl';
import { ATTACK_ON_TITAN } from '@/materials/dashboard/pictionary/AnimeStack/AnimeStack.stories';
import { ANIME_HINTS } from '@/materials/dashboard/pictionary/HintTile/HintTile.stories';

import CompactHints from './CompactHints';

const meta: Meta<typeof CompactHints> = {
	title: 'Dashboard/Pictionary/CompactHints',
	component: CompactHints,
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		docs: {
			description: {
				component: 'The hints over the canvas of Anime Pictionary on a tablet or a phone, where there is no room for tiles: the hint drawn now as a card with its picture and words, beside the buttons to more pictures on Google and to hide the hints, and the others below it as small buttons to draw as well. Hidden, the card shows only its number on stripes.',
			},
		},
	},
	args: {
		hints: ANIME_HINTS,
		drawnHints: [
			0,
			1,
		],
		isShowingHints: true,
		url: getImageSearchUrl(ATTACK_ON_TITAN, ANIME_HINTS[1]?.search ?? ''),
		onHintsToggle: fn(),
		onDrawAlso: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof CompactHints>;

export const Default: Story = {};
