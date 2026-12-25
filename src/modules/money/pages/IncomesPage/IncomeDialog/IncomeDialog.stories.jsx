import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import { MONEY_EVENT_MAP } from '@/modules/money/moneyStoryData';

import IncomeDialog from './IncomeDialog';

const meta = {
	title: 'Dashboard/Money/IncomeDialog',
	component: IncomeDialog,
	parameters: {
		msw: [
			http.post('*/rest/v1/incomes', () => new HttpResponse(null, { status: 201 })),
		],
		docs: {
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
	args: {
		events: MONEY_EVENT_MAP,
		onClose: fn(),
	},
};

export default meta;

export const Default = {};
