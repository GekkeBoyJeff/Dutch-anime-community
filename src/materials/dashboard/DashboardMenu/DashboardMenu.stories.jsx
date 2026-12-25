import { DASHBOARD_MENU } from '@/materials/materialsStoryData';

import DashboardMenu from './DashboardMenu';

const meta = {
	title: 'Dashboard/DashboardMenu',
	component: DashboardMenu,
	parameters: {
		layout: 'fullscreen',
		column: 2,
	},
};

export default meta;

export const Default = {
	args: DASHBOARD_MENU,
};

// On Start with two mail conversations whose incoming mail nobody has opened yet: a red dot on "Berichten", and below
// the desktop width on the menu's tab, because "Berichten" has no tab of its own.
export const NewsBehindMenu = {
	args: {
		...DASHBOARD_MENU,
		currentPath: '/dashboard/',
		modules: [
			...DASHBOARD_MENU.modules,
			{
				key: 'messages',
				label: 'Berichten',
				icon: 'mail',
				url: '/dashboard/berichten/mail/',
				access: 'edit',
				hasNews: true,
				pages: [
					{
						label: 'Mail',
						icon: 'mail',
						url: '/dashboard/berichten/mail/',
						count: 2,
					},
				],
			},
		],
	},
};

// A member on Start: only Start, Evenementen and Jij, the button to their card where the bell stands, and a red dot on
// "Evenementen" for a notification about one of their events that they have not opened yet.
export const Member = {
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
