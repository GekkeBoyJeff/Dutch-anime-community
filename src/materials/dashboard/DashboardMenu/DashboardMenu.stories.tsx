// Storybook stories for DashboardMenu: the whole menu with a few modules, "Jij" and "Help", and a member's menu with
// the card button and the dot on "Evenementen"; resize the canvas to a phone or a tablet to see the bars at the top and
// the bottom.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import DashboardMenu from './DashboardMenu';
import type { DashboardMenuProps } from './DashboardMenu';

// The menu of a yakuza who is also the treasurer, on "Geld › Declaraties", with a few modules, "Jij", "Help" and the
// bell.
export const DASHBOARD_MENU: DashboardMenuProps = {
	currentPath: '/dashboard/geld/declaraties/',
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
		{
			key: 'members',
			label: 'Leden',
			icon: 'users',
			url: '/dashboard/leden/',
			access: 'edit',
			pages: [
				{
					label: 'Iedereen',
					icon: 'users',
					url: '/dashboard/leden/',
				},
				{
					label: 'Tickets',
					icon: 'chat',
					url: '/dashboard/leden/tickets/',
					count: 1,
				},
				{
					label: 'Bans',
					icon: 'ban',
					url: '/dashboard/leden/bans/',
					count: 2,
				},
				{
					label: 'Logboek',
					icon: 'history',
					url: '/dashboard/leden/logboek/',
				},
			],
		},
		{
			key: 'money',
			label: 'Geld',
			icon: 'euro',
			url: '/dashboard/geld/kosten/',
			access: 'edit',
			pages: [
				{
					label: 'Kosten',
					icon: 'euro',
					url: '/dashboard/geld/kosten/',
				},
				{
					label: 'Inkomsten',
					icon: 'arrow-down',
					url: '/dashboard/geld/inkomsten/',
				},
				{
					label: 'Declaraties',
					icon: 'file',
					url: '/dashboard/geld/declaraties/',
					count: 3,
				},
				{
					label: 'Jaaroverzicht',
					icon: 'list',
					url: '/dashboard/geld/jaaroverzicht/',
				},
			],
		},
		{
			key: 'content',
			label: 'Inhoud',
			icon: 'layers',
			url: '/dashboard/inhoud/',
			access: 'read',
			pages: [
				{
					label: 'Pagina’s',
					icon: 'file',
					url: '/dashboard/inhoud/',
				},
				{
					label: 'Posts',
					icon: 'edit',
					url: '/dashboard/inhoud/posts/',
				},
			],
		},
		{
			key: 'manage',
			label: 'Beheer',
			icon: 'sliders',
			url: '/dashboard/beheer/',
			access: 'none',
			pages: [],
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
				label: 'Declaraties',
				icon: 'file',
				url: '/dashboard/jij/declaraties/',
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
		role: 'Yakuza · penningmeester',
	},
	help: [
		{
			label: 'Handboek',
			url: '/dashboard/handboek/',
			icon: 'book',
		},
	],
	hasNotificationList: true,
	onSignOut: fn(),
	onOpenSearch: fn(),
	onOpenNotifications: fn(),
	onOpenCard: fn(),
};

const meta: Meta<typeof DashboardMenu> = {
	title: 'Dashboard/DashboardMenu',
	component: DashboardMenu,
	// The menu's data is shared, not a story: DashboardShell's story shows the same menu.
	excludeStories: ['DASHBOARD_MENU'],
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
