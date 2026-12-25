import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import type { LetterMarkSize } from '@/types/shapes';

import LetterMark, { LETTER_MARK_TONES } from './LetterMark';

// Every size, smallest first, for the size control.
const SIZES: LetterMarkSize[] = [32, 40, 48, 52, 56];

const meta: Meta<typeof LetterMark> = {
	title: 'Basics/LetterMark',
	component: LetterMark,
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
