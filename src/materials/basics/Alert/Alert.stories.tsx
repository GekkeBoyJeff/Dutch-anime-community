// Storybook stories for Alert: a warning above a form (Default), something to wait for (Open), good news (Good), what is
// fixed (Neutral), something that went wrong (Error), and an offer with the button that takes it (WithAction). Every tone
// is in the controls.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import Alert, { ALERT_TONES } from './Alert';

const meta: Meta<typeof Alert> = {
	title: 'Basics/Alert',
	component: Alert,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'A message that stays in the page, with its colour for what it asks of the reader. Screen readers read a warning and an error out straight away.',
			},
		},
	},
	argTypes: {
		tone: {
			control: 'inline-radio',
			options: ALERT_TONES,
		},
	},
};

export default meta;

type Story = StoryObj<typeof Alert>;

export const Default: Story = {
	args: {
		tone: 'warning',
		text: 'Nog niet vol: zondag 14:00 – 16:00 (1 van min. 2). Versturen kan; een gat blijft open voor de staff.',
	},
};

export const Open: Story = {
	args: {
		tone: 'open',
		icon: 'clock',
		title: 'Inschrijven kan tot dinsdag 18 november 23:59',
		text: 'Kies blokken van 2 uur. Tot dan wijzig je ze zelf; daarna staat het rooster vast.',
	},
};

export const Good: Story = {
	args: {
		tone: 'good',
		icon: 'check',
		title: 'Je blokken zijn er',
		text: 'Het event-team deelde je in: zaterdag 10:00 – 14:00. Kun je een blok toch niet? Dat vraag je hier.',
	},
};

export const Neutral: Story = {
	args: {
		tone: 'neutral',
		icon: 'lock',
		title: 'Het rooster staat vast',
		text: 'Een gat vullen kan nog. Eruit? Dat vraag je het event-team.',
	},
};

export const Error: Story = {
	args: {
		tone: 'error',
		icon: 'warning',
		title: 'De mailserver weigert het wachtwoord',
		text: 'Nieuwe mail komt pas weer binnen als het klopt.',
	},
};

export const WithAction: Story = {
	args: {
		tone: 'neutral',
		icon: 'copy',
		title: 'Het programma van vorig jaar overnemen?',
		text: 'Opbouw en Meet & greet, met dezelfde tijden. Daarna pas je aan wat anders is.',
		action: {
			variant: 'outline',
			value: 'Overnemen',
			onClick: fn(),
		},
	},
};
