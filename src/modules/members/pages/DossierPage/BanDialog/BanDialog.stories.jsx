import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import { DOSSIER_MEMBER } from '@/modules/members/membersStoryData';

import BanDialog from './BanDialog';

const meta = {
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
		member: DOSSIER_MEMBER,
		onClose: fn(),
	},
};

export default meta;

export const Default = {};

export const AfterThirdRed = {
	args: {
		reason: 'Derde rode warn',
	},
};
