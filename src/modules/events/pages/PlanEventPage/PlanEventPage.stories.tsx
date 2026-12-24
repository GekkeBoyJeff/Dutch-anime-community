import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { EVENT_ANSWERS } from '@/modules/events/pages/EventPage/EventPage.stories';

import PlanEventPage from './PlanEventPage';

const meta: Meta<typeof PlanEventPage> = {
	title: 'Dashboard/Events/PlanEventPage',
	component: PlanEventPage,
	parameters: {
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/evenementen/plannen/',
				query: {},
			},
		},
		msw: EVENT_ANSWERS,
		docs: {
			story: {
				inline: false,
				height: '72rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof PlanEventPage>;

export const Default: Story = {};

export const Published: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { id: '2' },
			},
		},
	},
};

export const Missing: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { id: '99' },
			},
		},
	},
};

export const Failed: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { id: '2' },
			},
		},
		msw: [],
	},
};
