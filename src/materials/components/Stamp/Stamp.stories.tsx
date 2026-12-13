// Storybook stories for Stamp: a con's badge in purple with its name and season in the circle and its name and day
// under it (Default), the dashed stamp of the next con (Upcoming), and a small stamp as in a row of badges (Small).
// Every colour a convention can have is in the tone control.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { LETTER_MARK_TONES } from '@/materials/basics/LetterMark/LetterMark';

import Stamp from './Stamp';

const meta: Meta<typeof Stamp> = {
	title: 'Components/Stamp',
	component: Stamp,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'A round stamp, such as the badge of a con where a member\'s card was scanned: a short name in a circle with two rings in its colour, with what it stands for under it. The colour is one of the tints of the design system that a convention can have. The circle is dashed in that colour for a stamp that is still to come, and empty for a place where a stamp can come; a small stamp holds only its name and year.',
			},
		},
	},
	argTypes: {
		tone: {
			control: 'inline-radio',
			options: LETTER_MARK_TONES,
		},
	},
};

export default meta;

type Story = StoryObj<typeof Stamp>;

export const Default: Story = {
	args: {
		value: 'DCC',
		text: 'Winter ’25',
		title: 'DCC winter',
		sub: '14 dec 2025',
		tone: 'purple',
	},
};

export const Upcoming: Story = {
	args: {
		label: 'Volgende',
		value: 'DCC',
		text: '21 nov',
		title: 'DCC winter',
		sub: '21 – 22 nov',
		tone: 'plum',
		isUpcoming: true,
	},
};

export const Small: Story = {
	args: {
		value: 'DCC',
		text: '’25',
		tone: 'purple',
		size: 's',
	},
};
