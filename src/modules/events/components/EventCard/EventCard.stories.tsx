// Storybook stories for EventCard: the standard card of the site's agenda, with the date, the cost and the host
// (Default), and the card of "Op de planning" on Start, its photo to its edges, with how soon it is and who comes
// (FullBleed).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import EventCard from './EventCard';

const meta: Meta<typeof EventCard> = {
	title: 'Components/EventCard',
	component: EventCard,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'One event in an agenda: a photo with how soon it is and the cost as tags, the date, what happens, time and place, who comes, who hosts it and "In je agenda". With a url the whole card is the link. An event without a photo shows its `placeholder` (PhotoPlaceholder) instead. The site\'s agenda shows the date and the cost on the standard card (Default); "Op de planning" on Start shows how soon it is and who comes on the card whose photo runs to its edges (FullBleed).',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof EventCard>;

export const Default: Story = {
	args: {
		title: 'Dutch Comic Con',
		dateLabel: '21 november',
		weekdayLabel: 'zaterdag',
		text: 'De DAC-stand staat in de Fan Village. Zaterdag om 15:00 is de DAC Meet, de grote groepsfoto.',
		timeLabel: 'Za en zo, hele dag',
		placeLabel: 'Jaarbeurs Utrecht',
		tag: 'Eigen conticket',
		media: {
			src: '/media/demo-photo.jpg',
			alt: '',
		},
		hostLabel: 'Het standteam',
		hostAvatarUrl: '/media/demo-avatar.jpg',
		url: '/agenda',
		calendarUrl: '/agenda',
	},
};

export const FullBleed: Story = {
	args: {
		variant: 'full-bleed',
		title: 'Spelletjesmiddag',
		countdown: 'Over 10 dagen',
		timeLabel: 'Zo 29 nov · 13:00 – 18:00',
		placeLabel: 'Den Haag',
		placeholder: 'creative',
		status: {
			value: 'Aangemeld',
			tone: 'good',
			icon: 'check',
		},
		url: '/dashboard/evenementen/evenement/?id=21',
	},
};
