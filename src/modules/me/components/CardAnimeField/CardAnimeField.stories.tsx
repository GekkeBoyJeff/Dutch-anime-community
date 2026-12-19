// Storybook stories for CardAnimeField: an anime filled in (Default), and the suggestions for what is typed (Suggestions).
// Mock Service Worker answers the list of titles that the build makes.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { expect, fn, screen, waitFor } from 'storybook/test';

import type { AnimeTitle } from '@/modules/pictionary/data/animeCatalog';

import CardAnimeField from './CardAnimeField';

const TITLES: AnimeTitle[] = [
	{
		mal_id: 52991,
		title: 'Sousou no Frieren',
		title_english: 'Frieren: Beyond Journey’s End',
		synonyms: [],
		type: 'TV',
		year: 2023,
		popularity: 500000,
	},
	{
		mal_id: 59978,
		title: 'Sousou no Frieren 2nd Season',
		title_english: 'Frieren: Beyond Journey’s End Season 2',
		synonyms: [],
		type: 'TV',
		year: 2026,
		popularity: 200000,
	},
	{
		mal_id: 20583,
		title: 'Haikyuu!!',
		title_english: 'HAIKYU!!',
		synonyms: [],
		type: 'TV',
		year: 2014,
		popularity: 700000,
	},
];

// The answer of the list of titles, for every story that shows the field.
export const ANIME_TITLES_ANSWER = http.get('*/anime-titles.json', () => HttpResponse.json(TITLES));

const meta: Meta<typeof CardAnimeField> = {
	title: 'Dashboard/Me/CardAnimeField',
	component: CardAnimeField,
	// ANIME_TITLES_ANSWER is shared data, not a story.
	excludeStories: ['ANIME_TITLES_ANSWER'],
	parameters: {
		dashboardPanel: true,
		msw: [ANIME_TITLES_ANSWER],
		docs: { description: { component: 'Your favourite anime, with suggestions while you type. An anime the list does not know can be typed as well.' } },
	},
	args: {
		value: 'Frieren',
		onValueChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof CardAnimeField>;

export const Default: Story = {};

// Typing opens the list under the field.
export const Suggestions: Story = {
	play: async ({ canvas, userEvent }) => {
		await userEvent.type(canvas.getByRole('combobox', { name: 'Favoriete anime' }), '{End} ');
		await waitFor(() => expect(screen.getByRole('option', { name: /Frieren: Beyond Journey’s End Season 2/ })).toBeVisible());
	},
};
