// Storybook stories for PlaceholderPage: a module's page that has no screen yet ("Beheer › Koppelingen"), and Help,
// which stands outside the modules.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import PlaceholderPage from './PlaceholderPage';

const meta: Meta<typeof PlaceholderPage> = {
	title: 'Dashboard/PlaceholderPage',
	component: PlaceholderPage,
	parameters: {
		layout: 'padded',
		// PlaceholderPage reads the modules from the dashboard's layout and its place from the address (usePathname).
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: { pathname: '/dashboard/beheer/koppelingen/' },
		},
		docs: {
			description: {
				component: 'A dashboard page without a screen yet: the same header as every page, and an empty state under it.',
			},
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
