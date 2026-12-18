// Storybook stories for TimelineItem: a step that is done (Default), one that waits for someone (Waiting), one still to
// come (Next), a warn with what can be done about it (WithActions), a note with its text and a menu (Note), and what no
// longer counts (Quiet).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import TimelineItem from './TimelineItem';

const meta: Meta<typeof TimelineItem> = {
	title: 'Components/TimelineItem',
	component: TimelineItem,
	parameters: {
		layout: 'padded',
		// A moment stands in a list.
		list: true,
		docs: {
			description: {
				component: 'One moment on a line through time: an icon in a circle, what happened, when or by whom, and what came with it. An ol holds the moments, and each draws the line to the one under it.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof TimelineItem>;

export const Default: Story = {
	args: {
		title: 'Ingediend',
		sub: 'Vandaag 17:42',
		icon: 'check',
		tone: 'green',
	},
};

export const Waiting: Story = {
	args: {
		title: 'Name kijkt ernaar',
		sub: 'Meestal binnen 3 dagen',
		icon: 'clock',
		tone: 'yellow',
	},
};

export const Next: Story = {
	args: {
		title: 'Betalen',
		icon: 'euro',
	},
};

export const WithActions: Story = {
	args: {
		title: 'Gele warn · spoilers zonder spoilertag',
		sub: 'Name Surname · 10 november 2026',
		link: {
			value: 'Bericht in Discord',
			url: 'https://discord.com/channels/100000000000000001/100000000000000002/100000000000000003',
			target: '_blank',
		},
		text: 'Telt tot 10 november 2027',
		icon: 'flag',
		tone: 'yellow',
		actions: [{
			variant: 'outline',
			value: 'Intrekken',
			onClick: fn(),
		}],
	},
};

export const Note: Story = {
	args: {
		title: 'Notitie',
		sub: 'Second · 12 november 2026',
		quote: 'Reageert goed op een DM. Eerst rustig aanspreken voordat er een warn komt.',
		icon: 'file',
		tone: 'purple',
		menuItems: [{
			label: 'Verwijderen',
			icon: 'trash',
			isDanger: true,
			onClick: fn(),
		}],
	},
};

export const Quiet: Story = {
	args: {
		title: 'Rode warn · schelden in #algemeen',
		sub: 'Second · 3 april 2026',
		text: 'Ingetrokken: Het was een ander lid',
		icon: 'flag',
		tone: 'red',
		isQuiet: true,
	},
};
