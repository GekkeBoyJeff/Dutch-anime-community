import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import { MONEY_CLAIM } from '@/modules/money/moneyStoryData';

import RejectClaimDialog from './RejectClaimDialog';

const meta = {
	title: 'Dashboard/Money/RejectClaimDialog',
	component: RejectClaimDialog,
	parameters: {
		msw: [
			http.post('*/rest/v1/rpc/reject_expense_claim', () => new HttpResponse(null, { status: 204 })),
		],
		docs: {
			story: {
				inline: false,
				height: '36rem',
			},
		},
	},
	args: {
		claim: MONEY_CLAIM,
		onClose: fn(),
	},
};

export default meta;

export const Default = {};
