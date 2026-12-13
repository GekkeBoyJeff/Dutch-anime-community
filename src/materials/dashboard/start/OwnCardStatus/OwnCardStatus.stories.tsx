// Storybook stories for OwnCardStatus: "Je kaart" and "Je status" on "Start" for a member in good standing (Default),
// and when loading the card fails (Failed). Mock Service Worker answers the card: the member's row, the secret behind
// the QR code, their warns, ban and what they gave on Ko-fi, and their visits to the stand.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { OWN_MEMBER } from '@/materials/dashboard/me/OwnOverviewPage/OwnOverviewPage.stories';
import { answerCount } from '@/materials/dashboard/start/LeadersStart/LeadersStart.stories';

import OwnCardStatus from './OwnCardStatus';

const meta: Meta<typeof OwnCardStatus> = {
	title: 'Dashboard/Start/OwnCardStatus',
	component: OwnCardStatus,
	parameters: {
		layout: 'padded',
		dashboard: true,
		msw: [
			http.get('*/rest/v1/members', () => HttpResponse.json(OWN_MEMBER)),
			http.post('*/rest/v1/rpc/my_card_token', () => HttpResponse.json('story-card-token')),
			http.post('*/rest/v1/rpc/my_warns', () => HttpResponse.json([])),
			http.post('*/rest/v1/rpc/my_ban', () => HttpResponse.json([])),
			http.post('*/rest/v1/rpc/my_support', () => HttpResponse.json({
				tier: null,
				since: null,
				total_cents: 0,
				may_be_on_thank_you_wall: false,
			})),
			http.head('*/rest/v1/scans', () => answerCount(3)),
		],
		docs: {
			description: {
				component: '"Je kaart" and "Je status" on "Start": the member\'s card, which tilts, turns and opens on the full screen as under "Jij", and where they stand with the house rules.',
			},
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof OwnCardStatus>;

export const Default: Story = {};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
