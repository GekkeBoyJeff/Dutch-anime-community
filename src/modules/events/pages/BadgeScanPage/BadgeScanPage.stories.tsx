// Storybook stories for BadgeScanPage: "Kaart scannen" on the day of a con, opened from Apps, with the day's visitors
// beside or under the camera (Default); on the day of a meetup (Meetup); on a day without a con or a meetup
// (NoEventToday); for someone who may not scan there (CannotScan); and when loading fails (Failed). The camera itself
// waits behind "Camera aanzetten" until a visitor of Storybook asks for it, so no story asks the browser for the camera
// on its own. Mock Service Worker answers the con or the meetup of today, its scans, the visitor search, counting a
// visitor found by name and taking a visit back. The scans are of today, so "Vandaag" lists them whenever the story is opened.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { MILLISECONDS_PER_DAY } from '@/lib/durations';
import { getDutchDay, parseDutchDateTime } from '@/lib/formatDates';
import { VISITOR_SEARCH_ANSWERS } from '@/modules/events/components/ScanVisitorDialog/ScanVisitorDialog.stories';

import BadgeScanPage from './BadgeScanPage';

const TODAY = getDutchDay(new Date());
const YESTERDAY = getDutchDay(new Date(Date.now() - MILLISECONDS_PER_DAY));

// The moment of a time on a day, Dutch time, as the database gives it.
const buildScannedAt = (day: string, time: string): string => parseDutchDateTime(`${day}T${time}`).toISOString();

// The con with a day today, as con_edition_days answers with its event.
const CON_DAYS = [
	{
		day: '2026-12-18',
		opens_at: '10:00:00',
		closes_at: '18:00:00',
		event: {
			id: 7,
			name: 'Dutch Comic Con winter',
			kind: 'con',
		},
	},
];

// The meetup of today, as the events table answers.
const MEETUPS = [
	{
		id: 12,
		name: 'Picknick in het park',
		kind: 'meetup',
	},
];

// Four visitors counted today, newest first, as event_scans() gives them.
const TODAY_SCANS = [
	{
		member_id: 2,
		scanned_on: TODAY,
		scanned_at: buildScannedAt(TODAY, '11:42'),
		name: 'Second Member',
		handle: 'second.member',
		photo_url: null,
	},
	{
		member_id: 4,
		scanned_on: TODAY,
		scanned_at: buildScannedAt(TODAY, '11:38'),
		name: 'Fourth Member',
		handle: 'fourth.member',
		photo_url: null,
	},
	{
		member_id: 5,
		scanned_on: TODAY,
		scanned_at: buildScannedAt(TODAY, '11:31'),
		name: 'Fifth Member',
		handle: 'fifth.member',
		photo_url: null,
	},
	{
		member_id: 6,
		scanned_on: TODAY,
		scanned_at: buildScannedAt(TODAY, '11:24'),
		name: 'Sixth Member',
		handle: 'sixth.member',
		photo_url: null,
	},
];

// The con's scans: those of today, and one of yesterday.
const SCANS = [
	...TODAY_SCANS,
	{
		member_id: 8,
		scanned_on: YESTERDAY,
		scanned_at: buildScannedAt(YESTERDAY, '15:12'),
		name: 'Eighth Member',
		handle: 'eighth.member',
		photo_url: null,
	},
];

// What counting a visitor found by name answers (one card_scan): a visitor not counted yet, counted now, without the
// ban status and favourite anime that only a scanned card shows.
const COUNTED = {
	is_counted: true,
	member_id: 3,
	scanned_on: TODAY,
	scanned_at: buildScannedAt(TODAY, '11:45'),
	visits: 5,
	name: 'Third Member',
	handle: 'third.member',
	photo_url: null,
	favourite_anime: null,
	rank: 'member',
	is_banned: null,
	banned_since: null,
};

const meta: Meta<typeof BadgeScanPage> = {
	title: 'Dashboard/Events/BadgeScanPage',
	component: BadgeScanPage,
	parameters: {
		layout: 'fullscreen',
		fullScreenTool: true,
		dashboard: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/evenementen/scannen/',
			},
		},
		msw: [
			http.get('*/rest/v1/con_edition_days', () => HttpResponse.json(CON_DAYS)),
			http.get('*/rest/v1/events', () => HttpResponse.json([])),
			http.post('*/rest/v1/rpc/event_scans', () => HttpResponse.json(SCANS)),
			http.post('*/rest/v1/rpc/scan_member', () => HttpResponse.json(COUNTED)),
			http.post('*/rest/v1/rpc/undo_visit', () => new HttpResponse(null, { status: 204 })),
			...VISITOR_SEARCH_ANSWERS,
		],
		docs: {
			description: {
				component: '"Kaart scannen", for whoever may use Apps, a con\'s own staff and the event team at a meetup, on the day of a con or a meetup: the camera over the whole screen, a bar after each scan with "Ongedaan" to take a visit back, and "Vandaag" with the day\'s visitors (beside the camera on a laptop, under it on a tablet, as a tab on a phone). A visitor counts once per event; one whose card will not scan is found by their username.',
			},
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof BadgeScanPage>;

export const Default: Story = {};

export const Meetup: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/con_edition_days', () => HttpResponse.json([])),
			http.get('*/rest/v1/events', () => HttpResponse.json(MEETUPS)),
			http.post('*/rest/v1/rpc/event_scans', () => HttpResponse.json(TODAY_SCANS)),
			http.post('*/rest/v1/rpc/scan_member', () => HttpResponse.json(COUNTED)),
			http.post('*/rest/v1/rpc/undo_visit', () => new HttpResponse(null, { status: 204 })),
			...VISITOR_SEARCH_ANSWERS,
		],
	},
};

export const NoEventToday: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/con_edition_days', () => HttpResponse.json([])),
			http.get('*/rest/v1/events', () => HttpResponse.json([])),
		],
	},
};

export const CannotScan: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/con_edition_days', () => HttpResponse.json(CON_DAYS)),
			http.get('*/rest/v1/events', () => HttpResponse.json([])),
			http.post('*/rest/v1/rpc/event_scans', () => HttpResponse.json({
				code: '42501',
				message: 'event_scans: scanning is for whoever may scan at this event (private.can_scan), on its day',
			}, { status: 403 })),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
