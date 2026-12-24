import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { BADGES, NEXT_CON } from '@/modules/me/components/BadgeStamps/BadgeStamps.stories';

import OwnBadgesPage from './OwnBadgesPage';

const meta: Meta<typeof OwnBadgesPage> = {
	title: 'Dashboard/Me/OwnBadgesPage',
	component: OwnBadgesPage,
	parameters: {
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/jij/badges/',
			},
		},
		msw: [
			http.post('*/rest/v1/rpc/my_badges', () => HttpResponse.json(BADGES)),
			http.post('*/rest/v1/rpc/my_next_con', () => HttpResponse.json(NEXT_CON)),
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

type Story = StoryObj<typeof OwnBadgesPage>;

export const Default: Story = {};

export const NoBadges: Story = {
	parameters: {
		msw: [
			http.post('*/rest/v1/rpc/my_badges', () => HttpResponse.json([])),
			http.post('*/rest/v1/rpc/my_next_con', () => HttpResponse.json(NEXT_CON)),
		],
	},
};

export const NothingPlanned: Story = {
	parameters: {
		msw: [
			http.post('*/rest/v1/rpc/my_badges', () => HttpResponse.json([])),
			http.post('*/rest/v1/rpc/my_next_con', () => HttpResponse.json([])),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
