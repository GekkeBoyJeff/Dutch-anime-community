// Storybook stories for ScanVisitorDialog: "Zoek een bezoeker" open, where typing two letters finds visitors by their
// username, each with "Tellen" or, already counted, when (Default), and the search that did not load (Failed). Mock
// Service Worker answers the search (search_visitors).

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
		layout: 'padded',
		// The search reads a query.
		dashboard: true,
		msw: VISITOR_SEARCH_ANSWERS,
		docs: {
			description: {
				component: '"Zoek een bezoeker" in "Kaart scannen": a visitor whose card will not scan, found by their username and counted with the "Tellen" on their row. A visitor already counted at this event shows when instead.',
			},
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
