import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import PlaceholderPage from './PlaceholderPage';

const meta: Meta<typeof PlaceholderPage> = {
	title: 'Dashboard/PlaceholderPage',
	component: PlaceholderPage,
	parameters: {
		// PlaceholderPage reads the modules from the dashboard's layout and its place from the address (usePathname).
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: { pathname: '/dashboard/beheer/koppelingen/' },
		},
	},
};

export default meta;

type Story = StoryObj<typeof PlaceholderPage>;

export const Default: Story = {};

export const Help: Story = {
	parameters: {
		nextjs: {
			navigation: { pathname: '/dashboard/help/' },
		},
	},
};
