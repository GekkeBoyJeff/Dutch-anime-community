// Storybook stories for TodayDrawings: four rounds of today, three guessed and one not, each with its drawing, on a
// card as wide as the column beside the stack (Default), and large in a row of cards of their own, as the
// "Publieksscherm" shows them between rounds (Row).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import TodayDrawings from './TodayDrawings';
import type { TodayDrawing } from './TodayDrawings';

// A drawing as the game keeps it, on its white paper in the shape 4 by 3, with lines in ink: as a data address, the way
// a picture made in the browser is shown.
const toDrawingUrl = (viewBox: string, lines: string): string => {
	const [left, top] = viewBox.split(' ');
	const drawing = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"><rect x="${left}" y="${top}" width="100%" height="100%" fill="#ffffff"/><g fill="none" stroke="#1f1620" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">${lines}</g></svg>`;

	return `data:image/svg+xml,${encodeURIComponent(drawing)}`;
};

// Four rounds of today, the last one first; the stories of the chooser show them too.
export const TODAY_DRAWINGS: TodayDrawing[] = [
	{
		number: 4,
		title: 'Jujutsu Kaisen',
		guessedAfterSeconds: 48,
		media: {
			src: toDrawingUrl('300 90 560 420', '<path d="M470 300 Q468 410 580 432 Q692 410 690 300"/><path d="M462 268 Q470 214 520 200 L508 160 L548 190 L560 140 L586 188 L616 150 L620 196 L664 176 L650 220 Q694 240 698 280"/><path d="M456 262 Q580 236 704 262 L700 318 Q580 296 460 320 Z" fill="#1f1620" fill-opacity=".9"/><path d="M704 270 Q740 280 752 312 M704 290 Q730 300 738 330"/><path d="M548 392 Q580 404 612 392"/>'),
			alt: '',
		},
	},
	{
		number: 3,
		title: 'One Piece',
		guessedAfterSeconds: 21,
		media: {
			src: toDrawingUrl('0 0 400 300', '<path d="M60 196c0-14 64-26 140-26s140 12 140 26-64 26-140 26S60 210 60 196z"/><path d="M118 180c0-58 36-92 82-92s82 34 82 92"/><path d="M120 158c50-12 110-12 160 0" stroke="#a9573f" stroke-width="16"/>'),
			alt: '',
		},
	},
	{
		number: 2,
		title: 'Pokémon',
		guessedAfterSeconds: 9,
		media: {
			src: toDrawingUrl('0 0 400 300', '<circle cx="200" cy="150" r="104"/><path d="M96 150h208"/><circle cx="200" cy="150" r="26" fill="#ffffff"/><path d="M104 120a104 104 0 0 1 192 0" stroke="#a9573f" stroke-width="14"/>'),
			alt: '',
		},
	},
	{
		number: 1,
		title: 'Death Note',
		guessedAfterSeconds: null,
		media: {
			src: toDrawingUrl('0 0 400 300', '<rect x="128" y="46" width="150" height="206" rx="8"/><path d="M128 70h-12M128 110h-12M128 150h-12M128 190h-12M128 230h-12"/><path d="M160 104h86M160 132h60"/>'),
			alt: '',
		},
	},
];

const meta: Meta<typeof TodayDrawings> = {
	title: 'Dashboard/Pictionary/TodayDrawings',
	component: TodayDrawings,
	// Shared data, not a story: the stories of the chooser show the same rounds.
	excludeStories: ['TODAY_DRAWINGS'],
	parameters: {
		column: 4,
		docs: {
			description: {
				component: 'The rounds of Anime Pictionary played today on this device, small on a card beside the stack and large in a row on the "Publieksscherm" between rounds: each drawing with its anime and how long it took to guess, or "Niet geraden". A round drawn on paper shows the anime\'s cover instead.',
			},
		},
	},
	args: {
		items: TODAY_DRAWINGS,
	},
};

export default meta;

type Story = StoryObj<typeof TodayDrawings>;

export const Default: Story = {};

export const Row: Story = {
	args: {
		layout: 'row',
	},
	parameters: {
		column: 12,
	},
};
