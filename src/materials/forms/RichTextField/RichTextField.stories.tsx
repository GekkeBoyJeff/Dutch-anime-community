// Storybook stories for RichTextField: a closing with a chip for the name of whoever answers, its tool "+ Naam" at the
// end of the bar and the banner that always stands under it (Default), and an empty answer as plain text, without a
// box, with its grey text; its bar shows once words are selected (Plain).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import RichTextField from './RichTextField';

const meta: Meta<typeof RichTextField> = {
	title: 'Forms/RichTextField',
	component: RichTextField,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'A few lines of text with bold, italic and links to a web page or an e-mail address, under a TextToolbar; its HTML is cleaned. A token is a stand-in the text may hold, shown as a chip and stored as its text; its tool ("+ Naam") stands at the end of the bar. From the tablet up the field is a box with its dark bar inside, at the top; on a phone it is flat, with a light bar above the text, which stands on the keyboard while the field has focus, with "Klaar" to close it. Plain, it is only the text, without a box, inside a box its consumer draws; its bar then stands just above words while they are selected, on a phone on the keyboard.',
			},
		},
	},
	args: {
		value: '<p>Groetjes,<br>{name}<br><strong>Dutch Anime Community</strong><br><a href="https://dutchanimecommunity.nl">dutchanimecommunity.nl</a></p>',
		ariaLabel: 'Afsluiting',
		tokens: [
			{
				value: 'Naam',
				text: '{name}',
			},
		],
		media: {
			variant: 'plain',
			src: '/media/mail-banner.png',
			alt: 'Dutch Anime Community',
			size: 349,
			ratio: '3by1',
			mode: 'fit',
			caption: 'Staat altijd onder elke afsluiting en kan niet weg',
		},
		onValueChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof RichTextField>;

export const Default: Story = {};

export const Plain: Story = {
	args: {
		value: '',
		ariaLabel: 'Antwoord aan naam@example.com',
		placeholder: 'Schrijf een antwoord aan Name',
		tokens: [],
		variant: 'plain',
		media: undefined,
	},
};
