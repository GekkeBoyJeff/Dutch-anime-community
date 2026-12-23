// Storybook stories for AppCard: an app with a laptop's screen that opens when clicked (Default), one with a phone's
// screen (Phone), and one that is not there yet, which says "Binnenkort" and opens nothing (ComingSoon).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import AppCard from './AppCard';

const meta: Meta<typeof AppCard> = {
	title: 'Dashboard/Apps/AppCard',
	component: AppCard,
	parameters: {
		layout: 'padded',
		column: 3,
		docs: {
			description: {
				component: 'One app on "Apps": a small picture of its own screen, its name, what it does in one line, and where it runs. Its name is the link to the app, stretched over the whole tile; one that is not there yet says so.',
			},
		},
	},
	args: {
		media: {
			src: '/media/app-pictionary.webp',
			alt: 'Anime Pictionary: een getekende kraai, de tijd en de hints',
		},
		screen: 'laptop',
		title: 'Anime Pictionary',
		text: 'Iemand tekent een anime, het publiek raadt welke het is.',
		facts: [
			{
				icon: 'presentation',
				text: 'Podium, met publieksscherm',
			},
		],
		url: '/dashboard/apps/pictionary/',
	},
};

export default meta;

type Story = StoryObj<typeof AppCard>;

export const Default: Story = {};

export const Phone: Story = {
	args: {
		media: {
			src: '/media/app-scanner.webp',
			alt: 'Kaart scannen: de camera met een DAC-kaart in het kader',
		},
		screen: 'phone',
		title: 'Kaart scannen',
		text: 'Scan de DAC-kaart van een bezoeker. Het bezoek telt mee voor vandaag.',
		facts: [
			{
				icon: 'smartphone',
				text: 'Telefoon, tablet of laptop',
			},
		],
		url: '/dashboard/evenementen/scannen/',
	},
};

export const ComingSoon: Story = {
	args: {
		media: {
			src: '/media/app-photo-booth.webp',
			alt: 'Fotobooth: de foto met de rand van DAC en een QR-code naar Discord',
		},
		title: 'Fotobooth',
		text: 'Een peace-teken en klik: de foto staat meteen in onze Discord.',
		facts: [
			{
				icon: 'camera',
				text: 'Laptop of tablet met camera',
			},
		],
		url: undefined,
		tag: 'Binnenkort',
	},
};
