// Storybook stories for BadgeStamps: the card "Badges" with three badges and the next con, large from the laptop width
// up and a row of small stamps below it (Default), the row of small stamps at every width as on "Start" (Row), without
// a badge yet (NoBadges), without a badge and without a con planned (NothingPlanned), and when loading fails (Failed).
// Mock Service Worker answers my_badges() and my_next_con().

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import BadgeStamps from './BadgeStamps';

// The badges as my_badges() gives them, the newest first: two editions of one convention, and a con whose name says
// no more than its convention's.
export const BADGES = [
	{
		event_id: 12,
		event_name: 'Dutch Comic Con zomer',
		convention_name: 'Dutch Comic Con',
		short_name: 'DCC',
		colour: 'plum',
		scanned_on: '2026-06-20',
	},
	{
		event_id: 9,
		event_name: 'Heroes Made in Asia',
		convention_name: 'Heroes Made in Asia',
		short_name: 'HMIA',
		colour: 'red',
		scanned_on: '2026-03-21',
	},
	{
		event_id: 5,
		event_name: 'Dutch Comic Con winter',
		convention_name: 'Dutch Comic Con',
		short_name: 'DCC',
		colour: 'plum',
		scanned_on: '2025-12-14',
	},
];

// The next con as my_next_con() gives it: a list with one row.
export const NEXT_CON = [
	{
		event_id: 14,
		event_name: 'Dutch Comic Con winter',
		convention_name: 'Dutch Comic Con',
		short_name: 'DCC',
		colour: 'plum',
		starts_at: '2026-11-21T10:00:00+01:00',
		ends_at: '2026-11-22T17:00:00+01:00',
		place: 'Jaarbeurs Utrecht',
	},
];

const meta: Meta<typeof BadgeStamps> = {
	title: 'Dashboard/Me/BadgeStamps',
	component: BadgeStamps,
	// BADGES and NEXT_CON are shared data, not stories: OwnOverviewPage and OwnBadgesPage answer with them too.
	excludeStories: ['BADGES', 'NEXT_CON'],
	parameters: {
		layout: 'padded',
		dashboard: true,
		msw: [
			http.post('*/rest/v1/rpc/my_badges', () => HttpResponse.json(BADGES)),
			http.post('*/rest/v1/rpc/my_next_con', () => HttpResponse.json(NEXT_CON)),
		],
		docs: {
			description: {
				component: 'The card "Badges": a stamp for every con where your card was scanned at the DAC stand, with the next con dashed, from the laptop width up; below it a row of small stamps with how many there are and the next chance. With `layout="row"` ("Start") the row shows at every width.',
			},
			story: {
				inline: false,
				height: '22rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof BadgeStamps>;

export const Default: Story = {};

export const Row: Story = {
	args: {
		layout: 'row',
	},
};

export const NoBadges: Story = {
	parameters: {
		msw: [
			http.post('*/rest/v1/rpc/my_badges', () => HttpResponse.json([])),
			http.post('*/rest/v1/rpc/my_next_con', () => HttpResponse.json(NEXT_CON)),
		],
	},
};

export const NothingPlanned: Story = {
	parameters: {
		msw: [
			http.post('*/rest/v1/rpc/my_badges', () => HttpResponse.json([])),
			http.post('*/rest/v1/rpc/my_next_con', () => HttpResponse.json([])),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
