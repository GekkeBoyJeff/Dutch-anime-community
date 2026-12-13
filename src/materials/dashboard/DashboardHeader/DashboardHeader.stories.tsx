// Storybook stories for DashboardHeader: the header of a detail (Default), of a module's page (Page), of a detail
// inside a detail with its parent in the breadcrumb (DetailInADetail), and of a draft with two buttons, which below the
// desktop width float above the tab bar as the main one with the other in a ⋯ menu (SeveralActions). On the Docs page
// each story runs in a frame of its own, so the buttons that float at the bottom of the screen stay in their story.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import DashboardHeader from './DashboardHeader';

const meta: Meta<typeof DashboardHeader> = {
	title: 'Dashboard/DashboardHeader',
	component: DashboardHeader,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The header of every dashboard page: back, the breadcrumb, the title with its facts, the actions (only with edit access) and the tabs of a detail. Below the desktop width (on a phone and a tablet) the actions float just above the tab bar, as wide as it: the main one, the last, with its words, and the others in a ⋯ menu beside it; an action placed inline stays in the header. It reads the same modules as the menu.',
			},
			story: {
				inline: false,
				height: '24rem',
			},
		},
	},
	args: {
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
				access: 'edit',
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
					{
						label: 'Concepten',
						icon: 'edit',
						url: '/dashboard/evenementen/concepten/',
						count: 1,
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
					{
						label: 'Media',
						icon: 'image',
						url: '/dashboard/inhoud/media/',
					},
					{
						label: 'Enquêtes',
						icon: 'list',
						url: '/dashboard/inhoud/enquetes/',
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
			pages: [],
		},
	},
};

export default meta;

type Story = StoryObj<typeof DashboardHeader>;

export const Default: Story = {
	args: {
		currentPath: '/dashboard/evenementen/evenement/?id=dcc-winter&deel=rooster',
		title: 'Dutch Comic Con winter',
		media: {
			src: '/media/dcc-2024-groep.webp',
		},
		facts: [
			{
				text: '21 en 22 november',
				icon: 'calendar',
			},
			{
				text: 'Jaarbeurs Utrecht',
				icon: 'map-pin',
			},
		],
		tag: {
			value: 'Con',
			tone: 'purple',
		},
		actions: [
			{
				value: 'Aanpassen',
				variant: 'outline',
				icon: 'edit',
			},
		],
		tabs: [
			{
				label: 'Overzicht',
				url: '/dashboard/evenementen/evenement/?id=dcc-winter',
			},
			{
				label: 'Programma',
				url: '/dashboard/evenementen/evenement/?id=dcc-winter&deel=programma',
			},
			{
				label: 'Staff',
				url: '/dashboard/evenementen/evenement/?id=dcc-winter&deel=staff',
				count: 10,
			},
			{
				label: 'Rooster',
				url: '/dashboard/evenementen/evenement/?id=dcc-winter&deel=rooster',
				count: 1,
			},
			{
				label: 'Kosten',
				url: '/dashboard/evenementen/evenement/?id=dcc-winter&deel=kosten',
			},
			{
				label: 'Na afloop',
				url: '/dashboard/evenementen/evenement/?id=dcc-winter&deel=na-afloop',
			},
		],
	},
};

export const Page: Story = {
	args: {
		currentPath: '/dashboard/evenementen/',
		title: 'Evenementen',
		actions: [
			{
				value: 'Nieuw evenement',
				icon: 'plus',
			},
		],
	},
};

export const DetailInADetail: Story = {
	args: {
		currentPath: '/dashboard/inhoud/enquetes/enquete/antwoorden/?id=2&vraag=8',
		title: 'Nog een idee?',
		parent: {
			value: 'Welke meetup wil je in 2027?',
			url: '/dashboard/inhoud/enquetes/enquete/?id=2',
		},
		facts: [{ text: '88 antwoorden' }],
		actions: [
			{
				value: 'Exporteren',
				variant: 'outline',
				icon: 'download',
				iconPosition: 'end',
			},
		],
	},
};

export const SeveralActions: Story = {
	args: {
		currentPath: '/dashboard/evenementen/evenement/?id=kerst-watchparty',
		title: 'Kerst-watchparty',
		parent: {
			value: 'Concepten',
			url: '/dashboard/evenementen/concepten/',
		},
		facts: [
			{
				text: 'Zaterdag 19 december · 20:00',
				icon: 'calendar',
			},
			{
				text: 'Online · Discord',
				icon: 'map-pin',
			},
		],
		tag: {
			value: 'Concept',
			tone: 'yellow',
		},
		actions: [
			{
				value: 'Aanpassen',
				variant: 'outline',
				icon: 'edit',
			},
			{
				value: 'Publiceren',
				icon: 'globe',
			},
		],
	},
};
