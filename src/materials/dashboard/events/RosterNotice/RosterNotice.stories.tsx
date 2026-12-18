// Storybook stories for RosterNotice: while staff choose their own blocks (Default), once the roster is fixed (Fixed),
// good news from the event team (Good), and an answer that asks for a second look (Attention).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import RosterNotice from './RosterNotice';

const meta: Meta<typeof RosterNotice> = {
	title: 'Dashboard/Events/RosterNotice',
	component: RosterNotice,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The line about a con\'s roster for its staff: an icon, a bold title and a sentence, in the colour of what it asks: something to do, good news, or a second look.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof RosterNotice>;

export const Default: Story = {
	args: {
		icon: 'clock',
		title: 'Inschrijven kan tot dinsdag 18 november 23:59',
		text: 'Kies blokken van 2 uur. Tot dan wijzig je ze zelf; daarna staat het rooster vast.',
		tone: 'open',
	},
};

export const Fixed: Story = {
	args: {
		icon: 'lock',
		title: 'Het rooster staat vast',
		text: 'Een gat vullen kan nog. Eruit? Dat vraag je het event-team.',
	},
};

export const Good: Story = {
	args: {
		icon: 'check',
		title: 'Je blokken zijn er',
		text: 'Het event-team deelde je in: zaterdag 10:00 – 14:00. Kun je een blok toch niet? Dat vraag je hier.',
		tone: 'good',
	},
};

export const Attention: Story = {
	args: {
		icon: 'chat',
		title: 'Het event-team heeft je nodig',
		text: '“Kun je tot 15:00 blijven?” Je staat er nog op.',
		tone: 'attention',
	},
};
