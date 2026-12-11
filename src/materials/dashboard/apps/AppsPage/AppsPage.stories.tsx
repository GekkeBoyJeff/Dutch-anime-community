// Storybook stories for AppsPage: "Apps" with its header and a card per app (Default). The page loads no data: it
// draws its apps from its own list and its header from the dashboard.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import AppsPage from './AppsPage';

const meta: Meta<typeof AppsPage> = {
	title: 'Dashboard/Apps/AppsPage',
	component: AppsPage,
	parameters: {
		layout: 'padded',
		dashboard: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/apps/',
			},
		},
		docs: {
			description: {
				component: '"Apps": the tools DAC uses at the stand and on the podium, a card per app, for stand-staff and higher.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof AppsPage>;

export const Default: Story = {};
