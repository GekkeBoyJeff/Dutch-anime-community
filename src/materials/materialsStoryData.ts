import { fn } from 'storybook/test';

import type { MediaProps } from '@/materials/basics/Media/Media';
import type { DashboardMenuProps } from '@/materials/dashboard/DashboardMenu/DashboardMenu';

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

// A demo image and video that other stories import, so every story uses the same files.
// `satisfies` keeps `src` typed as a plain string, so a story can use `demoImage.src` as a url.
export const demoImage = {
	type: 'image' as const,
	src: '/media/demo.png',
	alt: 'Demo image',
} satisfies MediaProps;
export const demoVideo = {
	type: 'video' as const,
	src: '/media/demo.mp4',
	alt: 'Demo video',
} satisfies MediaProps;
