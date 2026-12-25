import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import type { DossierMember } from '@/modules/members/data/dossier';

import BanDialog from './BanDialog';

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

const meta: Meta<typeof BanDialog> = {
	title: 'Dashboard/Members/BanDialog',
	component: BanDialog,
	parameters: {
		msw: [
			http.post('*/rest/v1/rpc/ban_member', () => HttpResponse.json(7)),
		],
		docs: {
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
	args: {
		member: MEMBER,
		onClose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof BanDialog>;

export const Default: Story = {};

export const AfterThirdRed: Story = {
	args: {
		reason: 'Derde rode warn',
	},
};
