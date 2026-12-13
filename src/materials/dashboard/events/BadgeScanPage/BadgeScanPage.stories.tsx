// Storybook stories for BadgeScanPage: "Kaart scannen" on the day of a con, opened from Apps, with the day's visitors
// beside or under the camera (Default); on a day without a con (NoConToday); for someone who may not scan there
// (CannotScan); and when loading fails (Failed). The camera itself waits behind "Camera aanzetten" until a visitor of
// Storybook asks for it, so no story asks the browser for the camera on its own. Mock Service Worker answers the con of
// today, its scans, the visitor search and counting a visitor found by name.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { VISITOR_SEARCH_ANSWERS } from '@/materials/dashboard/events/ScanVisitorDialog/ScanVisitorDialog.stories';

import BadgeScanPage from './BadgeScanPage';

// The con with a day today, as con_edition_days answers with its event.
const TODAY = [
	{
		id: 11,
		event_id: 7,
		event: { name: 'Dutch Comic Con winter' },
	},
];

// Four visitors counted today, newest first, and one yesterday.
const SCANS = [
	{
		member_id: 2,
		day_id: 11,
		scanned_at: '2027-01-30T10:42:00Z',
		name: 'Second Member',
		handle: 'second.member',
		photo_url: null,
	},
	{
		member_id: 4,
		day_id: 11,
		scanned_at: '2027-01-30T10:38:00Z',
		name: 'Fourth Member',
		handle: 'fourth.member',
		photo_url: null,
	},
	{
		member_id: 5,
		day_id: 11,
		scanned_at: '2027-01-30T10:31:00Z',
		name: 'Fifth Member',
		handle: 'fifth.member',
		photo_url: null,
	},
	{
		member_id: 6,
		day_id: 11,
		scanned_at: '2027-01-30T10:24:00Z',
		name: 'Sixth Member',
		handle: 'sixth.member',
		photo_url: null,
	},
	{
		member_id: 8,
		day_id: 10,
		scanned_at: '2027-01-29T14:12:00Z',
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
	day_id: 11,
	scanned_at: '2027-01-30T10:45:00Z',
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
		dashboard: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/evenementen/scannen/',
			},
		},
		msw: [
			http.get('*/rest/v1/con_edition_days', () => HttpResponse.json(TODAY)),
			http.post('*/rest/v1/rpc/con_scans', () => HttpResponse.json(SCANS)),
			http.post('*/rest/v1/rpc/scan_member', () => HttpResponse.json(COUNTED)),
			...VISITOR_SEARCH_ANSWERS,
		],
		docs: {
			description: {
				component: '"Kaart scannen", for whoever may use Apps and the con\'s own staff, on a day of a con: the camera over the whole screen, a bar after each scan, and "Vandaag" with the day\'s visitors (beside the camera on a laptop, under it on a tablet, as a tab on a phone). A visitor counts once per con; one whose card will not scan is found by their username.',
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

export const NoConToday: Story = {
	parameters: {
		msw: [http.get('*/rest/v1/con_edition_days', () => HttpResponse.json([]))],
	},
};

export const CannotScan: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/con_edition_days', () => HttpResponse.json(TODAY)),
			http.post('*/rest/v1/rpc/con_scans', () => HttpResponse.json({
				code: '42501',
				message: 'con_scans: scanning is for whoever may use Apps or is on the con\'s staff',
			}, { status: 403 })),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
