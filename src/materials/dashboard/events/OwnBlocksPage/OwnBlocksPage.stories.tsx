// Storybook stories for OwnBlocksPage: "Mijn blokken" of a con two weeks from now while the staff still chooses, with
// the viewer's block ticked and every block that is not full open to tick (Default), once the roster is fixed, with
// only the gap to join and "Ik kan toch niet" (Fixed), a con without days yet (Empty), a con the viewer is not on the
// staff of (Missing), and the page when loading fails (Failed). The days are counted from the moment the story opens.
// Mock Service Worker answers the con with its day, blocks, staff, roster and phase. Never press "Opslaan" or
// "Versturen": they save (choose_blocks, request_withdrawal).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import type { ConEditionDay, LoadedConEdition } from '@/data/events/conEdition';
import { getDutchDay, parseDutchDateTime } from '@/lib/formatDates';
import { buildConAnswers, EVENT_LIST_ANSWERS } from '@/materials/dashboard/events/EventPage/EventPage.stories';
import { CON_TODAY, TODAY_DAY } from '@/materials/dashboard/start/ConDay/ConDay.stories';

import OwnBlocksPage from './OwnBlocksPage';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const NOW = Date.now();

// The con's day two weeks from now, as the database writes a day ("2026-12-25").
const COMING_DATE = getDutchDay(new Date(NOW + 14 * DAY));

// When its first block starts: 10:00 Dutch time.
const FIRST_BLOCK_START = parseDutchDateTime(`${COMING_DATE}T10:00`).getTime();

// The day of the con of today, two weeks on: three blocks of two hours from 10:00, none started, with the same people
// in them. The viewer (staff 11) stands in the second; the third is a person short.
const COMING_DAY: ConEditionDay = {
	...TODAY_DAY,
	day: COMING_DATE,
	date: parseDutchDateTime(`${COMING_DATE}T12:00`),
	opensAt: '10:00',
	closesAt: '16:00',
	blocks: TODAY_DAY.blocks.map((block, index) => ({
		...block,
		startsAt: new Date(FIRST_BLOCK_START + index * 2 * HOUR),
		endsAt: new Date(FIRST_BLOCK_START + (index + 1) * 2 * HOUR),
		hasStarted: false,
		isOver: false,
	})),
};

// The con of today as it was two weeks before: its day still to come, and the staff choosing their own blocks until
// a week from now.
export const COMING_CON: LoadedConEdition = {
	...CON_TODAY,
	settings: {
		...CON_TODAY.settings,
		signup_closes_at: new Date(NOW + 7 * DAY).toISOString(),
	},
	days: [COMING_DAY],
	phase: 'open',
};

const meta: Meta<typeof OwnBlocksPage> = {
	title: 'Dashboard/Events/OwnBlocksPage',
	component: OwnBlocksPage,
	// COMING_CON is shared data, not a story: the scanner shows the same con on a day it is not on.
	excludeStories: ['COMING_CON'],
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/evenementen/mijn-blokken/',
				query: { id: '3' },
			},
		},
		msw: [...buildConAnswers(COMING_CON), ...EVENT_LIST_ANSWERS],
		docs: {
			description: {
				component: '"Mijn blokken", for someone on a con\'s staff: per day whether they can come, and which blocks they take. While the roster is open they choose and change freely; once it is fixed they can only fill a gap, and getting out is a request to the event team.',
			},
			story: {
				inline: false,
				height: '48rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof OwnBlocksPage>;

export const Default: Story = {};

export const Fixed: Story = {
	parameters: {
		msw: [
			...buildConAnswers({
				...COMING_CON,
				settings: {
					...COMING_CON.settings,
					signup_closes_at: new Date(NOW - DAY).toISOString(),
				},
				phase: 'fixed',
			}),
			...EVENT_LIST_ANSWERS,
		],
	},
};

export const Empty: Story = {
	parameters: {
		msw: [
			...buildConAnswers({
				...COMING_CON,
				days: [],
			}),
			...EVENT_LIST_ANSWERS,
		],
	},
};

export const Missing: Story = {
	parameters: {
		msw: [
			...buildConAnswers({
				...COMING_CON,
				staff: COMING_CON.staff.filter((person) => !person.isMe),
			}),
			...EVENT_LIST_ANSWERS,
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
