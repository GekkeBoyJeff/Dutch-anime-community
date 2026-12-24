import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { countScans, OWN_MEMBER } from '@/modules/me/pages/OwnOverviewPage/OwnOverviewPage.stories';

import OwnStatus from './OwnStatus';

// What the card asks besides the warns: the row, the secret behind the QR code, the ban (none), what the member gave
// (nothing, as my_support() gives it with .single(): one object) and the scans.
const CARD_ANSWERS = [
	http.get('*/rest/v1/members', () => HttpResponse.json(OWN_MEMBER)),
	http.post('*/rest/v1/rpc/my_card_token', () => HttpResponse.json('story-card-token')),
	http.post('*/rest/v1/rpc/my_ban', () => HttpResponse.json([])),
	http.post('*/rest/v1/rpc/my_support', () => HttpResponse.json({
		tier: null,
		since: null,
		total_cents: 0,
		may_be_on_thank_you_wall: false,
	})),
	http.head('*/rest/v1/scans', countScans),
];

// A yellow warn that counts until far ahead, as my_warns() gives it.
const WARN = {
	id: 11,
	colour: 'yellow',
	reason: 'Schelden in #algemeen',
	created_at: '2026-11-28T20:10:00Z',
	counts_until: '2099-01-01T00:00:00Z',
	is_combined: false,
	merged_into: null,
};

const meta: Meta<typeof OwnStatus> = {
	title: 'Dashboard/Me/OwnStatus',
	component: OwnStatus,
	parameters: {
		dashboard: true,
		msw: [
			...CARD_ANSWERS,
			http.post('*/rest/v1/rpc/my_warns', () => HttpResponse.json([])),
		],
		docs: {
			story: {
				inline: false,
				height: '14rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof OwnStatus>;

export const Default: Story = {};

export const Warned: Story = {
	parameters: {
		msw: [
			...CARD_ANSWERS,
			http.post('*/rest/v1/rpc/my_warns', () => HttpResponse.json([WARN])),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
