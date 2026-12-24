import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { DASHBOARD_MENU } from '@/materials/materialsStoryData';

import DashboardMenu from './DashboardMenu';

const meta: Meta<typeof DashboardMenu> = {
	title: 'Dashboard/DashboardMenu',
	component: DashboardMenu,
	parameters: {
		layout: 'fullscreen',
		column: 2,
	},
};

export default meta;

type Story = StoryObj<typeof DashboardMenu>;

export const Default: Story = {
	args: DASHBOARD_MENU,
};

// A member on Start: only Start, Evenementen and Jij, the button to their card where the bell stands, and a red dot on
// "Evenementen" for a notification about one of their events that they have not opened yet.
export const Member: Story = {
	args: {
		...DASHBOARD_MENU,
		currentPath: '/dashboard/',
		modules: [
			{
				key: 'start',
				label: 'Start',
				icon: 'home',
				url: '/dashboard/',
				access: 'edit',
				pages: [],
			},
			{
				key: 'events',
				label: 'Evenementen',
				icon: 'calendar',
				url: '/dashboard/evenementen/',
				access: 'read',
				hasNews: true,
				pages: [
					{
						label: 'Overzicht',
						icon: 'calendar',
						url: '/dashboard/evenementen/',
					},
					{
						label: 'Mijn aanmeldingen',
						icon: 'ticket',
						url: '/dashboard/evenementen/aanmeldingen/',
					},
				],
			},
		],
		ownModule: {
			key: 'me',
			label: 'Jij',
			icon: 'user',
			url: '/dashboard/jij/',
			access: 'edit',
			pages: [
				{
					label: 'Overzicht',
					icon: 'id-card',
					url: '/dashboard/jij/',
				},
				{
					label: 'Meldingen',
					icon: 'bell',
					url: '/dashboard/jij/meldingen/',
				},
				{
					label: 'Gegevens',
					icon: 'settings',
					url: '/dashboard/jij/gegevens/',
				},
			],
		},
		member: {
			name: 'Name Surname',
			role: 'Lid',
		},
		help: [],
		hasNotificationList: false,
	},
};
