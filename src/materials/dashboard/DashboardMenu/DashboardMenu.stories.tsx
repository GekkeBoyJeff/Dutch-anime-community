// Storybook stories for DashboardMenu: the whole menu with a few modules, "Jij" and "Help", and a member's menu with
// the card button and the dot on "Evenementen"; resize the canvas to a phone or a tablet to see the bars at the top and
// the bottom.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { DASHBOARD_MENU } from '@/materials/materialsStoryData';

import DashboardMenu from './DashboardMenu';

const meta: Meta<typeof DashboardMenu> = {
	title: 'Dashboard/DashboardMenu',
	component: DashboardMenu,
	parameters: {
		layout: 'fullscreen',
		column: 2,
		docs: {
			description: {
				component: 'The one menu of the dashboard: the module you are in opens as a white block with its pages, your name opens Jij. Below the desktop width a top bar like the site\'s and a tab bar at the bottom, whose middle tab opens every module and page in MenuPanel, under the top bar; on a page with buttons of its own its card grows a row for them, which DashboardShell\'s story WithActions shows. A member, who has no list of notifications, has the button to their card where the bell stands, and a red dot on Evenementen while a notification about one of their events waits unopened.',
			},
		},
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
