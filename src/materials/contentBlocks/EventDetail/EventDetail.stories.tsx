// Storybook stories for the EventDetail block: a meetup (Default), a con, an online evening, and a meetup that took
// place, with its report (Past) and without one (PastWithoutReport), each with example data in place of what the site
// reads from Evenementen.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import EventDetail from './EventDetail';
import { eventDetailEditor } from './EventDetail.editor';

const meta: Meta<typeof EventDetail> = {
	title: 'ContentBlocks/Agenda en nieuws/EventDetail',
	component: EventDetail,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'The page of one event: the photo, the kind and the price, the title, the date and the place, the ticket with who else is going, what happens, who organises it, the programme and what is good to know. The ticket follows the kind: places and Ik ga at a meetup, your own con ticket with Ik ga ook and a link to the con’s ticket sale at a con, free and without signing up online. On a phone a bar with the ticket’s button stays at the bottom of the screen.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof EventDetail>;

export const Default: Story = {
	args: {
		...eventDetailEditor.startProps,
		breadcrumb: [
			{
				value: 'Agenda',
				url: '/agenda/',
			},
			{
				value: 'Spelletjesmiddag in Den Haag',
			},
		],
		media: {
			src: '/media/spelletjesmiddag.webp',
			alt: 'Leden aan tafel bij een spelletjesmiddag',
		},
		kind: 'Meetup',
		price: 'Gratis',
		title: 'Spelletjesmiddag in Den Haag',
		day: '17',
		month: 'jan',
		dateLabel: 'Zaterdag 17 januari',
		timeLabel: '13:00 tot 18:00',
		placeLabel: 'Den Haag, Centrum',
		placeNote: 'Het adres zie je als je je hebt aangemeld',
		ticket: {
			title: 'Nog 8 plekken',
			note: 'Je meldt je aan met je Discord-account',
			action: {
				value: 'Ik ga',
			},
		},
		going: {
			items: [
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
			],
			value: 'Name Surname, Name Surname en 22 anderen gaan',
		},
		host: {
			label: 'Georganiseerd door',
			name: 'Name Surname · eventmanager',
			avatarUrl: '/media/demo-avatar.jpg',
		},
		about: {
			title: 'Wat we doen',
			text: 'Een middag bordspellen en kaartspellen, van Dobble tot Catan. Neem gerust je eigen spel mee. Er is altijd iemand die de regels uitlegt, dus je hoeft niets te kennen.',
		},
		programme: {
			title: 'Programma',
			items: [
				{
					label: '13:00',
					value: 'Binnenkomen en kennismaken',
				},
				{
					label: '13:30',
					value: 'Spellen aan tafel',
				},
				{
					label: '16:00',
					value: 'Anime-quiz',
				},
				{
					label: '18:00',
					value: 'Wie wil, eet nog samen',
				},
			],
		},
		goodToKnow: {
			title: 'Goed om te weten',
			items: [
				{
					label: 'Mee',
					value: 'Je eigen spel, als je wilt. Drinken is er.',
				},
				{
					label: 'Leeftijd',
					value: '18+',
				},
			],
		},
		phoneBar: {
			title: 'Spelletjesmiddag',
			line: 'Za 17 jan · nog 8 plekken',
		},
	},
};

export const Con: Story = {
	args: {
		breadcrumb: [
			{
				value: 'Agenda',
				url: '/agenda/',
			},
			{
				value: 'Heroes Made in Asia',
			},
		],
		media: {
			src: '/media/hmia-2024-groep.webp',
			alt: 'De groepsfoto bij de DAC-stand',
		},
		kind: 'Con',
		price: 'Eigen conticket',
		title: 'Heroes Made in Asia',
		day: '31',
		month: 'jan',
		dateLabel: 'Zaterdag 31 januari',
		timeLabel: 'Hele dag',
		placeLabel: 'Gorinchem',
		placeNote: 'De DAC-stand staat in de hoofdhal',
		ticket: {
			title: 'Eigen conticket nodig',
			note: 'Het ticket koop je bij Heroes Made in Asia zelf. De stand en de DAC Meet zijn gratis.',
			action: {
				value: 'Ik ga ook',
			},
			link: {
				value: 'Kaartverkoop bij Heroes Made in Asia',
				url: 'https://example.com/tickets',
			},
		},
		host: {
			label: 'Georganiseerd door',
			name: 'Het standteam',
			avatarUrl: '/media/dac-logo.svg',
		},
		about: {
			title: 'Wat we doen',
			text: 'De DAC-stand met de fotobooth, het vriendenboekje en de DAC Meet.',
		},
		phoneBar: {
			title: 'Heroes Made in Asia',
			line: 'Za 31 jan',
		},
	},
};

export const Online: Story = {
	args: {
		breadcrumb: [
			{
				value: 'Agenda',
				url: '/agenda/',
			},
			{
				value: 'Watchparty',
			},
		],
		placeholder: 'online',
		kind: 'Online',
		price: 'Gratis',
		title: 'Watchparty in #cinema',
		day: '19',
		month: 'dec',
		dateLabel: 'Vrijdag 19 december',
		timeLabel: '20:00',
		placeLabel: 'Discord, #cinema',
		ticket: {
			title: 'Gratis, zonder aanmelden',
			note: 'Om 20:00 in #cinema op Discord. Schuif gewoon aan.',
			action: {
				value: 'Naar #cinema',
				url: 'https://discord.gg/',
			},
		},
		about: {
			title: 'Wat we doen',
			text: 'Drie afleveringen, samen kijken en kletsen in de chat.',
		},
		phoneBar: {
			title: 'Watchparty',
			line: 'Vr 19 dec',
		},
	},
};

export const Past: Story = {
	args: {
		breadcrumb: [
			{
				value: 'Agenda',
				url: '/agenda/',
			},
			{
				value: 'Efteling-meet',
			},
		],
		media: {
			src: '/media/efteling-groep.webp',
			alt: '',
		},
		kind: 'Meetup',
		price: 'Gratis',
		title: 'Efteling-meet',
		day: '6',
		month: 'dec',
		dateLabel: 'Zondag 6 december',
		timeLabel: '10:00',
		placeLabel: 'Efteling, Kaatsheuvel',
		ticket: {
			title: 'Dit event is geweest',
			note: 'Lees hoe het was in het verslag.',
			action: {
				value: 'Lees het verslag',
				url: '/nieuws/efteling-meet/',
			},
		},
		about: {
			title: 'Wat we doen',
			text: 'We spraken om 10:00 af bij de entree en lunchten om 13:00 bij restaurant Het Witte Paard.',
		},
	},
};

export const PastWithoutReport: Story = {
	args: {
		...Past.args,
		media: undefined,
		placeholder: 'sage',
		ticket: {
			title: 'Dit event is geweest',
			note: 'Er is nog geen verslag van.',
		},
	},
};
