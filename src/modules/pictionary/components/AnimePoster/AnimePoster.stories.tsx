// Storybook stories for AnimePoster: Attack on Titan with its three hints, ready to draw (Default), without hints, so it
// cannot be chosen (Disabled), and in the library, with its place on AniList, its dots and a label (InLibrary).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { buildAnimeHintsUrl } from '@/lib/urls/buildPictionaryUrls';
import { ATTACK_ON_TITAN, ONE_PIECE } from '@/modules/pictionary/components/AnimeStack/AnimeStack.stories';
import { getHintTag } from '@/modules/pictionary/lib/getHintTag';
import { getAnimeFacts } from '@/modules/pictionary/lib/readAnimeCatalog';

import AnimePoster from './AnimePoster';

const meta: Meta<typeof AnimePoster> = {
	title: 'Dashboard/Pictionary/AnimePoster',
	component: AnimePoster,
	parameters: {
		layout: 'padded',
		column: 3,
		docs: {
			description: {
				component: 'One anime in a grid of covers, such as the library or what a search found: its cover with a label on it, its title, and under it its facts, how many of its hints are written, or labels.',
			},
		},
	},
	args: {
		anime: ATTACK_ON_TITAN,
		tag: getHintTag(3),
		text: getAnimeFacts(ATTACK_ON_TITAN),
		onClick: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof AnimePoster>;

export const Default: Story = {};

export const Disabled: Story = {
	args: {
		tag: getHintTag(0),
		disabled: true,
	},
};

export const InLibrary: Story = {
	args: {
		anime: ONE_PIECE,
		tag: {
			value: '#14',
			tone: 'glass',
		},
		text: undefined,
		hintCount: 1,
		tags: [{
			value: 'Hint te lang',
			tone: 'yellow',
			icon: 'warning',
		}],
		url: buildAnimeHintsUrl(ONE_PIECE.mal_id, new URLSearchParams()),
		onClick: undefined,
	},
};
