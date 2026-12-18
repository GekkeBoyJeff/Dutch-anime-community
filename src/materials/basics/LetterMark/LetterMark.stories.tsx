// Storybook stories for LetterMark: a con's short name in the square of its colour (Default), and a con with a logo
// (Logo). Every colour a convention can have is in the tone control.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import LetterMark, { LETTER_MARK_TONES } from './LetterMark';
import type { LetterMarkSize } from './LetterMark';

// Every size, smallest first, for the size control.
const SIZES: LetterMarkSize[] = [32, 40, 48, 52, 56];

const meta: Meta<typeof LetterMark> = {
	title: 'Basics/LetterMark',
	component: LetterMark,
	parameters: {
		docs: {
			description: {
				component: 'The rounded square that stands for something with a name, such as a con, beside that name: its logo, or without one its short name in its colour, one of the tints of the design system.',
			},
		},
	},
	argTypes: {
		tone: {
			control: 'inline-radio',
			options: LETTER_MARK_TONES,
		},
		size: {
			control: 'inline-radio',
			options: SIZES,
		},
	},
};

export default meta;

type Story = StoryObj<typeof LetterMark>;

export const Default: Story = {
	args: {
		value: 'DCC',
		tone: 'plum',
		size: 40,
	},
};

export const Logo: Story = {
	args: {
		value: 'DAC',
		tone: 'plum',
		src: '/media/dac-logo-cutout.svg',
		size: 56,
	},
};
