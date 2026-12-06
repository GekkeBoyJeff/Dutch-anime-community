// Storybook stories for DashboardMenu: the whole menu with a few modules, "Jij" and "Help"; resize the canvas to see
// the rail and the phone bars.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import DashboardMenu from './DashboardMenu';

const meta: Meta<typeof DashboardMenu> = {
	title: 'Dashboard/DashboardMenu',
	component: DashboardMenu,
	parameters: {
		layout: 'fullscreen',
		column: 2,
		docs: {
			description: {
				component: 'The one menu of the dashboard: the module you are in opens as a white block with its pages, your name opens Jij. A rail of modules on a tablet, a tab bar on a phone.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof DashboardMenu>;

export const Default: Story = {
	args: {
		currentPath: '/dashboard/geld/declaraties/',
		modules: [
			{
				label: 'Start',
				icon: 'home',
				url: '/dashboard/',
				access: 'edit',
			},
			{
				label: 'Evenementen',
				icon: 'calendar',
				url: '/dashboard/evenementen/',
				access: 'read',
				pages: [
					{
						label: 'Overzicht',
						url: '/dashboard/evenementen/',
					},
					{
						label: 'Mijn aanmeldingen',
						url: '/dashboard/evenementen/aanmeldingen/',
					},
				],
			},
			{
				label: 'Leden',
				icon: 'users',
				url: '/dashboard/leden/',
				access: 'edit',
				pages: [
					{
						label: 'Iedereen',
						url: '/dashboard/leden/',
					},
					{
						label: 'Tickets',
						url: '/dashboard/leden/tickets/',
						count: 1,
					},
					{
						label: 'Bans',
						url: '/dashboard/leden/bans/',
						count: 2,
					},
					{
						label: 'Logboek',
						url: '/dashboard/leden/logboek/',
					},
				],
			},
			{
				label: 'Geld',
				icon: 'euro',
				url: '/dashboard/geld/kosten/',
				access: 'edit',
				pages: [
					{
						label: 'Kosten',
						url: '/dashboard/geld/kosten/',
					},
					{
						label: 'Inkomsten',
						url: '/dashboard/geld/inkomsten/',
					},
					{
						label: 'Declaraties',
						url: '/dashboard/geld/declaraties/',
						count: 3,
					},
					{
						label: 'Jaaroverzicht',
						url: '/dashboard/geld/jaaroverzicht/',
					},
				],
			},
			{
				label: 'Inhoud',
				icon: 'layers',
				url: '/dashboard/inhoud/',
				access: 'read',
				pages: [
					{
						label: 'Pagina’s',
						url: '/dashboard/inhoud/',
					},
					{
						label: 'Posts',
						url: '/dashboard/inhoud/posts/',
					},
				],
			},
			{
				label: 'Beheer',
				icon: 'sliders',
				url: '/dashboard/beheer/',
				access: 'none',
			},
		],
		ownModule: {
			label: 'Jij',
			icon: 'user',
			url: '/dashboard/jij/',
			access: 'edit',
			pages: [
				{
					label: 'Overzicht',
					url: '/dashboard/jij/',
				},
				{
					label: 'Declaraties',
					url: '/dashboard/jij/declaraties/',
				},
				{
					label: 'Meldingen',
					url: '/dashboard/jij/meldingen/',
				},
				{
					label: 'Gegevens',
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
		notificationsUrl: '/dashboard/meldingen/',
		memberMenu: [
			{
				label: 'Je kaart',
				icon: 'id-card',
				url: '/dashboard/jij/',
			},
			{
				label: 'Gegevens',
				icon: 'user',
				url: '/dashboard/jij/gegevens/',
			},
			{
				label: 'Meldingen',
				icon: 'bell',
				url: '/dashboard/jij/meldingen/',
			},
			{
				label: 'Uitloggen',
				icon: 'logout',
			},
		],
	},
};
