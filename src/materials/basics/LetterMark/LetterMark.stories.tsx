// Storybook stories for LetterMark: a con's short name in its dark square.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import LetterMark from './LetterMark';
import type { LetterMarkSize } from './LetterMark';

// The three sizes, smallest first, for the size control.
const SIZES: LetterMarkSize[] = [32, 40, 48];

const meta: Meta<typeof LetterMark> = {
	title: 'Basics/LetterMark',
	component: LetterMark,
	parameters: {
		docs: {
			description: {
				component: 'The short name of something without a picture, such as a con, in a dark rounded square beside its full name.',
			},
		},
	},
	argTypes: {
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
		size: 40,
	},
};
