import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import { MONEY_EVENT_MAP } from '@/modules/money/moneyStoryData';
import { COSTS, YEAR_TOTALS } from '@/modules/money/pages/CostsPage/CostsPage.stories';
import { INCOMES } from '@/modules/money/pages/IncomesPage/IncomesPage.stories';

import YearOverview from './YearOverview';

const THIS_YEAR = new Date().getFullYear();

// The answers for one year, as the overview asks them: only the event and amount of each cost, only the kind and amount
// of each income, the totals of year_overview() as one object (.single()), and the year's row in money_years as a list
// (.maybeSingle()), which says it has a balance on 1 January.
export const YEAR_ANSWERS = [
	http.get('*/rest/v1/costs', () => HttpResponse.json(COSTS.map((cost) => ({
		event_id: cost.event_id,
		amount_cents: cost.amount_cents,
	})))),
	http.get('*/rest/v1/incomes', () => HttpResponse.json(INCOMES.map((income) => ({
		kind: income.kind,
		amount_cents: income.amount_cents,
	})))),
	http.post('*/rest/v1/rpc/year_overview', () => HttpResponse.json(YEAR_TOTALS)),
	http.get('*/rest/v1/money_years', () => HttpResponse.json([{ year: THIS_YEAR }])),
];

const meta: Meta<typeof YearOverview> = {
	title: 'Dashboard/Money/YearOverview',
	component: YearOverview,
	// YEAR_ANSWERS is shared data, not a story: YearOverviewPage answers with it too.
	excludeStories: ['YEAR_ANSWERS'],
	parameters: {
		dashboard: true,
		msw: YEAR_ANSWERS,
		docs: {
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
	args: {
		year: THIS_YEAR,
		events: MONEY_EVENT_MAP,
		isPrinting: false,
		onPrinted: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof YearOverview>;

export const Default: Story = {};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
