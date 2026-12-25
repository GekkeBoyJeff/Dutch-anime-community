import { fn } from 'storybook/test';

import { buildViewerMap } from '@/lib/dashboardModules';
import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import type { MediaProps } from '@/materials/basics/Media/Media';
import type { MenuFeaturedProps } from '@/materials/components/MenuFeatured/MenuFeatured';
import type { NextConCardProps } from '@/materials/contentBlocks/Hero/NextConCard/NextConCard';
import type { DashboardMenuProps } from '@/materials/dashboard/DashboardMenu/DashboardMenu';

// The dashboard as the Oyabun sees it, with edit access to every module and no internal role, worked out as the
// dashboard does for a real member.
export const OYABUN_VIEWER_MAP = buildViewerMap({
	access: {
		start: 'edit',
		events: 'edit',
		cons: 'edit',
		apps: 'edit',
		members: 'edit',
		money: 'edit',
		content: 'edit',
		messages: 'edit',
		manage: 'edit',
		me: 'edit',
	},
	rank: 'oyabun',
	hasInternalRole: false,
	isWebDeveloper: false,
});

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

// A row of faces: five, and three, every other one without a photo.
export const FACES: AvatarProps[] = [
	{
		src: '/media/demo-avatar.jpg',
	},
	{
	},
	{
		src: '/media/demo-avatar.jpg',
	},
	{
	},
	{
		src: '/media/demo-avatar.jpg',
	},
];
export const THREE_FACES: AvatarProps[] = [
	{
		src: '/media/demo-avatar.jpg',
	},
	{
	},
	{
		src: '/media/demo-avatar.jpg',
	},
];

// What the menus of "Community" (the watch party) and "Over DAC" (the team) show beside their pages.
export const WATCH_PARTY_FEATURED: MenuFeaturedProps = {
	imageUrl: '/media/amelia-knuffel.webp',
	caption: 'Elke vrijdag · 20:00',
	title: 'Watchparty in #cinema',
	text: 'Drie afleveringen, samen kijken en kletsen in de chat.',
	action: {
		value: 'Naar de agenda',
		url: '/agenda',
	},
};
export const TEAM_FEATURED: MenuFeaturedProps = {
	faces: FACES,
	caption: 'Het team',
	title: 'Iedereen met een rol',
	text: 'Leiding, yakuza, standcrew en events. Allemaal vrijwilligers.',
	action: {
		value: 'Bekijk het team',
		url: '/over-dac',
	},
};

// The next con as the Hero of "Agenda" shows it.
export const NEXT_CON: NextConCardProps = {
	day: '21',
	month: 'nov',
	title: 'Volgende: Dutch Comic Con winter',
	sub: 'Za 21 en zo 22 november · Jaarbeurs Utrecht',
	tags: [
		'Fan Village, hal 7',
		'DAC Meet za 15:00',
	],
	action: {
		value: 'Ik ga ook',
		url: '/events/dutch-comic-con-winter/',
		icon: 'arrow-up-right',
	},
};
