// Storybook stories for LetterMark: a con's short name in the square of its colour. Every colour a convention can have
// is in the tone control.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import LetterMark, { LETTER_MARK_TONES } from './LetterMark';
import type { LetterMarkSize } from './LetterMark';

// The three sizes, smallest first, for the size control.
const SIZES: LetterMarkSize[] = [32, 40, 48];

const meta: Meta<typeof LetterMark> = {
	title: 'Basics/LetterMark',
	component: LetterMark,
	parameters: {
		docs: {
			description: {
				component: 'The short name of something without a picture, such as a con, in a rounded square of its colour beside its full name. The colour is one of the tints of the design system.',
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
