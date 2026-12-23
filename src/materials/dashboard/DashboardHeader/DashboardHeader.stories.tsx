// Storybook stories for DashboardHeader, each on the page colour where the dashboard's frame puts it: the header of a
// detail (Default), of a module's page (Page), of a page with a search beside its title and facts under it
// (PageWithSearch), of a list whose Filter is a round button beside its title on a phone and whose main button floats
// above the tab bar there (TitleAction), of a detail inside a detail with its parent in the breadcrumb
// (DetailInADetail), of a draft with two buttons (SeveralActions), of a convention with its short name before its title
// and what DAC does there as tags among its facts (Convention), of a page in steps (Step), the member's name that "Jij" opens with (Hero), and
// only the breadcrumb, for a page whose content names it (Breadcrumb). Below the desktop width the header puts its
// buttons in the tab bar, which only the dashboard's frame draws, so a header on its own shows them on a desktop;
// DashboardShell's stories WithActions and WithFloatingAction show them in the tab bar.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import DashboardHeader from './DashboardHeader';

const meta: Meta<typeof DashboardHeader> = {
	title: 'Dashboard/DashboardHeader',
	component: DashboardHeader,
	parameters: {
		// The header stands on the page colour above a page's white panel, where the dashboard's frame puts a page.
		dashboardFrame: true,
		docs: {
			description: {
				component: 'The header of every dashboard page, on the page colour above its white panel with gold dots and DAC\'s logo faint behind it: the breadcrumb (on a detail with the way back), then the title large and heavy with its facts, the actions (only with edit access) and the tabs of a detail. Below the desktop width (on a phone and a tablet) the actions are the top row of the tab bar\'s card at the bottom: the main one, the last, as a wide button with its words, one placed `beside` it sharing that row with its words too, and the others in a ⋯ menu; a main one that is not wide floats at its own width at the right above the tabs, without the card. An action placed inline stays in the header, and one placed by the title stands beside the title on a phone only. A page in steps says below that width which step it is, under its title. Only the dashboard\'s frame draws the tab bar, so DashboardShell\'s stories WithActions, WithActionBeside and WithFloatingAction show that row. It reads the same modules as the menu. In the look `hero` it has no breadcrumb: the title, its facts as one line and its buttons under them at every width; in the look `breadcrumb` it shows only the way back and the breadcrumb, and its title is only read out.',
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
				key: 'cons',
				label: 'Cons',
				icon: 'ticket',
				url: '/dashboard/cons/',
				access: 'edit',
				pages: [],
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

export const PageWithSearch: Story = {
	args: {
		currentPath: '/dashboard/inhoud/posts/',
		facts: [
			{
				text: '12 posts · 2 concepten',
				icon: 'edit',
			},
		],
		search: {
			value: '',
			placeholder: 'Zoek in de posts',
			ariaLabel: 'Zoek in de posts op titel of tekst',
			onValueChange: fn(),
		},
	},
};

export const TitleAction: Story = {
	args: {
		currentPath: '/dashboard/evenementen/',
		search: {
			value: '',
			placeholder: 'Zoek in de evenementen',
			ariaLabel: 'Zoek in de evenementen op naam of plaats',
			onValueChange: fn(),
		},
		actions: [
			{
				ariaLabel: 'Filter',
				icon: 'list-filter',
				variant: 'outline',
				mobilePlace: 'title',
			},
			{
				value: 'Nieuw evenement',
				icon: 'plus',
				isWide: false,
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

export const Convention: Story = {
	args: {
		currentPath: '/dashboard/cons/conventie/?id=1',
		title: 'Dutch Comic Con',
		letterMark: {
			value: 'DCC',
			tone: 'plum',
		},
		facts: [
			{
				text: 'Stand',
				tone: 'butter',
			},
			{
				text: 'Events',
				tone: 'purple',
			},
			{
				text: 'Jaarbeurs Utrecht',
				icon: 'map-pin',
			},
			{
				text: '2 keer per jaar',
				icon: 'calendar',
			},
			{
				text: 'dutchcomiccon.com',
				icon: 'globe',
			},
		],
		actions: [
			{
				value: 'Verwijderen',
				variant: 'text-danger',
				icon: 'trash',
			},
			{
				value: 'Aanpassen',
				icon: 'edit',
			},
		],
		tabs: [
			{
				label: 'Overzicht',
				url: '/dashboard/cons/conventie/?id=1',
			},
			{
				label: 'Contacten',
				url: '/dashboard/cons/conventie/?id=1&deel=contacten',
				count: 3,
			},
			{
				label: 'Informatie',
				url: '/dashboard/cons/conventie/?id=1&deel=informatie',
			},
			{
				label: 'Documenten',
				url: '/dashboard/cons/conventie/?id=1&deel=documenten',
				count: 14,
			},
			{
				label: 'Edities',
				url: '/dashboard/cons/conventie/?id=1&deel=edities',
				count: 9,
			},
		],
	},
};

// A page in steps: below the desktop width the header says which step it is; a computer has the list of steps.
export const Step: Story = {
	args: {
		currentPath: '/dashboard/evenementen/nieuwe-editie/',
		title: 'Nieuwe editie',
		facts: [
			{
				text: 'Dutch Comic Con · de vorige was Zomer 2027',
			},
		],
		letterMark: {
			value: 'DCC',
			tone: 'plum',
		},
		step: {
			number: 4,
			count: 7,
			label: 'Programma',
			note: 'niet verplicht',
		},
	},
};

export const Hero: Story = {
	args: {
		currentPath: '/dashboard/jij/',
		variant: 'hero',
		title: 'Name Surname',
		facts: [
			{ text: 'Lid sinds 2024' },
			{ text: '@namesurname' },
		],
		actions: [
			{
				value: 'Kaart tonen',
				variant: 'tertiary',
				icon: 'id-card',
				onClick: fn(),
			},
		],
	},
};

export const Breadcrumb: Story = {
	args: {
		currentPath: '/dashboard/jij/supporter/',
		variant: 'breadcrumb',
		title: 'Supporter',
	},
};
