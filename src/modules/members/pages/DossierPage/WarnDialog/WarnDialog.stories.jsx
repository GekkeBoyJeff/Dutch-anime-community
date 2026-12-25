import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import { DOSSIER_MEMBER } from '@/modules/members/membersStoryData';

import WarnDialog from './WarnDialog';

const meta = {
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
		member: DOSSIER_MEMBER,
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

export const Default = {};

export const BeforeABan = {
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
