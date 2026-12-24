import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import ScanVisitorDialog from './ScanVisitorDialog';

// The visitors search_visitors() finds for any search of two letters or more.
export const VISITOR_SEARCH_ANSWERS = [
	http.post('*/rest/v1/rpc/search_visitors', () => HttpResponse.json([
		{
			member_id: 2,
			name: 'Second Member',
			handle: 'second.member',
			photo_url: null,
		},
		{
			member_id: 3,
			name: 'Third Member',
			handle: 'third.member',
			photo_url: null,
		},
	])),
];

const meta: Meta<typeof ScanVisitorDialog> = {
	title: 'Dashboard/Events/ScanVisitorDialog',
	component: ScanVisitorDialog,
	// The search's answer is shared data, not a story: the scanner's stories answer it too.
	excludeStories: ['VISITOR_SEARCH_ANSWERS'],
	parameters: {
		// The search reads a query.
		dashboard: true,
		msw: VISITOR_SEARCH_ANSWERS,
		docs: {
			story: {
				inline: false,
				height: '32rem',
			},
		},
	},
	args: {
		open: true,
		eventId: 7,
		scans: [
			{
				member_id: 2,
				scanned_on: '2027-01-30',
				scanned_at: '2027-01-30T10:42:00Z',
				name: 'Second Member',
				handle: 'second.member',
				photo_url: null,
			},
		],
		onConfirm: fn(),
		onClose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof ScanVisitorDialog>;

export const Default: Story = {};

export const Failed: Story = {
	parameters: {
		msw: [http.post('*/rest/v1/rpc/search_visitors', () => HttpResponse.json({ message: 'failed' }, { status: 500 }))],
	},
};
