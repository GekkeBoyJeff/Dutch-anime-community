// Storybook stories for ConventionEditions: the tab "Edities" of a convention with eleven editions, summer and winter,
// one still to come and one without costs, over two pages, as someone who may change Cons and Evenementen sees it
// (Default). Mock Service Worker answers "Bestaande con koppelen": the cons without a convention, and linking them.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { LOADED_CONVENTION } from '@/modules/cons/components/ConventionOverview/ConventionOverview.stories';
import type { ConventionEdition } from '@/modules/cons/data/conventions';

import ConventionEditions from './ConventionEditions';

// The editions oldest first, as the page loads them: ten that are over and one still to come.
const EDITIONS: ConventionEdition[] = [
	{
		eventId: 1,
		name: 'Zomer 2021',
		days: '17 – 18 juni',
		startsAt: '2021-06-17T08:00:00Z',
		endsAt: '2021-06-18T17:00:00Z',
		isPast: true,
		stand: 'C02',
		numbers: {
			staffCount: 7,
			scannedMembers: 240,
			costsCents: 36000,
		},
	},
	{
		eventId: 2,
		name: 'Winter 2021',
		days: '9 – 10 december',
		startsAt: '2021-12-09T08:00:00Z',
		endsAt: '2021-12-10T17:00:00Z',
		isPast: true,
		stand: 'C02',
		numbers: {
			staffCount: 8,
			scannedMembers: 296,
			costsCents: 39000,
		},
	},
	{
		eventId: 3,
		name: 'Zomer 2022',
		days: '15 – 16 juni',
		startsAt: '2022-06-15T08:00:00Z',
		endsAt: '2022-06-16T17:00:00Z',
		isPast: true,
		stand: 'C08',
		numbers: {
			staffCount: 11,
			scannedMembers: 402,
		},
	},
	{
		eventId: 4,
		name: 'Winter 2022',
		days: '14 – 15 december',
		startsAt: '2022-12-14T08:00:00Z',
		endsAt: '2022-12-15T17:00:00Z',
		isPast: true,
		stand: 'C08',
		numbers: {
			staffCount: 10,
			scannedMembers: 380,
			costsCents: 43000,
		},
	},
	{
		eventId: 5,
		name: 'Zomer 2023',
		days: '14 – 15 juni',
		startsAt: '2023-06-14T08:00:00Z',
		endsAt: '2023-06-15T17:00:00Z',
		isPast: true,
		stand: 'H24',
		numbers: {
			staffCount: 12,
			scannedMembers: 455,
			costsCents: 47000,
		},
	},
	{
		eventId: 6,
		name: 'Winter 2023',
		days: '13 – 14 december',
		startsAt: '2023-12-13T08:00:00Z',
		endsAt: '2023-12-14T17:00:00Z',
		isPast: true,
		stand: 'H24',
		numbers: {
			staffCount: 11,
			scannedMembers: 412,
			costsCents: 48000,
		},
	},
	{
		eventId: 7,
		name: 'Zomer 2024',
		days: '13 – 14 juni',
		startsAt: '2024-06-13T08:00:00Z',
		endsAt: '2024-06-14T17:00:00Z',
		isPast: true,
		stand: 'F12',
		numbers: {
			staffCount: 14,
			scannedMembers: 538,
			costsCents: 52000,
		},
	},
	{
		eventId: 8,
		name: 'Winter 2024',
		days: '21 – 22 november',
		startsAt: '2024-11-21T08:00:00Z',
		endsAt: '2024-11-22T17:00:00Z',
		isPast: true,
		stand: 'F12',
		numbers: {
			staffCount: 10,
			scannedMembers: 601,
			costsCents: 54500,
		},
	},
	{
		eventId: 9,
		name: 'Zomer 2025',
		days: '12 – 13 juni',
		startsAt: '2025-06-12T08:00:00Z',
		endsAt: '2025-06-13T17:00:00Z',
		isPast: true,
		stand: 'F12',
		numbers: {
			staffCount: 12,
			scannedMembers: 577,
			costsCents: 55000,
		},
	},
	{
		eventId: 10,
		name: 'Winter 2025',
		days: '20 – 21 november',
		startsAt: '2025-11-20T08:00:00Z',
		endsAt: '2025-11-21T17:00:00Z',
		isPast: true,
		stand: 'F12',
		numbers: {
			staffCount: 13,
			scannedMembers: 640,
			costsCents: 58000,
		},
	},
	{
		eventId: 11,
		name: 'Zomer 2027',
		days: '12 – 13 juni',
		startsAt: '2027-06-12T08:00:00Z',
		endsAt: '2027-06-13T17:00:00Z',
		isPast: false,
		stand: 'F12',
		numbers: {
			staffCount: 9,
			scannedMembers: 0,
		},
	},
];

// The cons under Evenementen without a convention, as con_editions gives them with their event.
const UNLINKED_CON_EDITIONS = [
	{
		event_id: 41,
		events: {
			name: 'Dutch Comic Con Winter 2020',
			starts_at: '2020-12-10T08:00:00Z',
			ends_at: '2020-12-11T17:00:00Z',
			place: 'Jaarbeurs Utrecht',
		},
	},
	{
		event_id: 42,
		events: {
			name: 'Dutch Comic Con Zomer 2020',
			starts_at: '2020-06-18T08:00:00Z',
			ends_at: '2020-06-19T17:00:00Z',
			place: 'Jaarbeurs Utrecht',
		},
	},
	{
		event_id: 43,
		events: {
			name: 'Comic Con Weekend',
			starts_at: '2020-04-02T08:00:00Z',
			ends_at: '2020-04-03T17:00:00Z',
			place: 'Ahoy, Rotterdam',
		},
	},
];

const meta: Meta<typeof ConventionEditions> = {
	title: 'Dashboard/Cons/ConventionEditions',
	component: ConventionEditions,
	parameters: {
		layout: 'padded',
		dashboard: true,
		msw: [
			http.get('*/rest/v1/con_editions', () => HttpResponse.json(UNLINKED_CON_EDITIONS)),
			http.patch('*/rest/v1/con_editions', () => HttpResponse.json([{ event_id: 41 }, { event_id: 42 }])),
		],
		docs: {
			description: {
				component: 'The tab "Edities" of a convention: its editions as a table, without a line around it, of what the system counts of each (the stand, the staff, the members scanned there, "Komt eraan" as a tag for one still to come, and the costs), with their average on top, a chevron at the end of each edition, sorting by every column, ten per page and a filter per group of editions, the group of the newest edition first, on one row with a line on how to sort. Whoever may change Cons and Evenementen links cons that are already under Evenementen to it here.',
			},
			story: {
				inline: false,
				height: '48rem',
			},
		},
	},
	args: {
		convention: {
			...LOADED_CONVENTION,
			editions: EDITIONS,
		},
	},
};

export default meta;

type Story = StoryObj<typeof ConventionEditions>;

export const Default: Story = {};
