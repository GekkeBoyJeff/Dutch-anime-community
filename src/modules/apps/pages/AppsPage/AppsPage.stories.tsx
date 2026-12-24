import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import AppsPage from './AppsPage';

const meta: Meta<typeof AppsPage> = {
	title: 'Dashboard/Apps/AppsPage',
	component: AppsPage,
	parameters: {
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/apps/',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof AppsPage>;

export const Default: Story = {};
