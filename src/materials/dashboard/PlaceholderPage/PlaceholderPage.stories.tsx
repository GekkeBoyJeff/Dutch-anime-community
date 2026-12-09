// Storybook stories for PlaceholderPage: a module's page that has no screen yet.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import PlaceholderPage from './PlaceholderPage';

const meta: Meta<typeof PlaceholderPage> = {
	title: 'Dashboard/PlaceholderPage',
	component: PlaceholderPage,
	parameters: {
		layout: 'padded',
		// PlaceholderPage reads the address with usePathname; this gives it one inside Storybook.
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

export const Default: Story = {
	args: {
		module: {
			key: 'manage',
			label: 'Beheer',
			icon: 'sliders',
			url: '/dashboard/beheer/',
			access: 'edit',
			pages: [
				{
					label: 'Rollen',
					icon: 'shield',
					url: '/dashboard/beheer/',
				},
				{
					label: 'Interne rollen',
					icon: 'id-card',
					url: '/dashboard/beheer/interne-rollen/',
				},
				{
					label: 'Logboek',
					icon: 'history',
					url: '/dashboard/beheer/logboek/',
				},
				{
					label: 'Koppelingen',
					icon: 'link',
					url: '/dashboard/beheer/koppelingen/',
					isMenuOnly: true,
				},
			],
		},
	},
};
