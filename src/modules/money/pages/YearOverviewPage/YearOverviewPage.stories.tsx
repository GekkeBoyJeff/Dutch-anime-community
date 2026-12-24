import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { YEAR_ANSWERS } from '@/modules/money/components/YearOverview/YearOverview.stories';
import { MONEY_EVENTS } from '@/modules/money/moneyStoryData';

import YearOverviewPage from './YearOverviewPage';

const meta: Meta<typeof YearOverviewPage> = {
	title: 'Dashboard/Money/YearOverviewPage',
	component: YearOverviewPage,
	parameters: {
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/geld/jaaroverzicht/',
			},
		},
		msw: [
			http.get('*/rest/v1/events', () => HttpResponse.json(MONEY_EVENTS)),
			...YEAR_ANSWERS,
		],
		docs: {
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof YearOverviewPage>;

export const Default: Story = {};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
