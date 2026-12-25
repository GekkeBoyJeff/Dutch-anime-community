import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import type { DossierMember } from '@/modules/members/data/dossier';

import WarnDialog from './WarnDialog';

const MEMBER: DossierMember = {
	id: 3,
	discordId: '300000000000000003',
	name: 'Third Member',
	handle: '@thirdmember',
	rank: 'member',
	isInServer: true,
	memberSince: new Date('2023-01-20T12:00:00Z'),
	lastSeenAt: '2026-12-09T20:15:00Z',
};

const meta: Meta<typeof WarnDialog> = {
	title: 'Dashboard/Members/WarnDialog',
	component: WarnDialog,
	parameters: {
		msw: [
			http.post('*/rest/v1/rpc/give_warn', () => HttpResponse.json([{ warn_id: 41, became_red: true, suggests_ban: false }])),
		],
		docs: {
			story: {
				inline: false,
				height: '52rem',
			},
		},
	},
	args: {
		member: MEMBER,
		standing: {
			yellow: 1,
			red: 0,
			isBanned: false,
		},
		onClose: fn(),
		onBanSuggested: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof WarnDialog>;

export const Default: Story = {};

export const BeforeABan: Story = {
	parameters: {
		msw: [
			http.post('*/rest/v1/rpc/give_warn', () => HttpResponse.json([{ warn_id: 41, became_red: true, suggests_ban: true }])),
		],
	},
	args: {
		standing: {
			yellow: 1,
			red: 2,
			isBanned: false,
		},
	},
};
