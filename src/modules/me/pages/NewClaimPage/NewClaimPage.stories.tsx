import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { MONEY_EVENTS } from '@/modules/money/moneyStoryData';

import NewClaimPage from './NewClaimPage';

const meta: Meta<typeof NewClaimPage> = {
	title: 'Dashboard/Me/NewClaimPage',
	component: NewClaimPage,
	parameters: {
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/jij/declaraties/nieuw/',
			},
		},
		msw: [
			http.post('*/rest/v1/rpc/treasurer_name', () => HttpResponse.json('Second')),
			http.get('*/rest/v1/events', () => HttpResponse.json(MONEY_EVENTS)),
		],
		docs: {
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof NewClaimPage>;

export const Default: Story = {};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
