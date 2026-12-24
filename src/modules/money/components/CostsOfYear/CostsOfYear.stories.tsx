import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import { MONEY_EVENT_MAP, MONEY_EVENTS } from '@/modules/money/moneyStoryData';
import { COSTS, MONEY_PEOPLE, PENDING_CLAIMS, YEAR_TOTALS } from '@/modules/money/pages/CostsPage/CostsPage.stories';

import CostsOfYear from './CostsOfYear';

const meta: Meta<typeof CostsOfYear> = {
	title: 'Dashboard/Money/CostsOfYear',
	component: CostsOfYear,
	parameters: {
		dashboard: true,
		msw: [
			http.get('*/rest/v1/costs', () => HttpResponse.json(COSTS)),
			http.get('*/rest/v1/expense_claims', () => HttpResponse.json(PENDING_CLAIMS)),
			http.post('*/rest/v1/rpc/year_overview', () => HttpResponse.json(YEAR_TOTALS)),
			http.post('*/rest/v1/rpc/money_people', () => HttpResponse.json(MONEY_PEOPLE)),
		],
		docs: {
			story: {
				inline: false,
				height: '48rem',
			},
		},
	},
	args: {
		events: MONEY_EVENT_MAP,
		onSelectCost: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof CostsOfYear>;

export const Default: Story = {};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
