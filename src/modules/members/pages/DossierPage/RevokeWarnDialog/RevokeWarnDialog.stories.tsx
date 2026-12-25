import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import RevokeWarnDialog from './RevokeWarnDialog';

const meta: Meta<typeof RevokeWarnDialog> = {
	title: 'Dashboard/Members/RevokeWarnDialog',
	component: RevokeWarnDialog,
	parameters: {
		msw: [
			http.post('*/rest/v1/rpc/revoke_warn', () => new HttpResponse(null, { status: 204 })),
		],
		docs: {
			story: {
				inline: false,
				height: '30rem',
			},
		},
	},
	args: {
		warn: {
			id: 12,
			colour: 'yellow',
			reason: 'Spoilers zonder spoilertag',
			createdAt: '2026-11-10T21:45:00Z',
			countsUntil: '2099-01-01T00:00:00Z',
			isCombined: false,
			mergedInto: null,
			revokedAt: null,
			revokeReason: null,
			isCounting: true,
			givenBy: 'Name Surname',
		},
		onClose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof RevokeWarnDialog>;

export const Default: Story = {};
