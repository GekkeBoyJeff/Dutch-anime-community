// Storybook stories for IconMark: one icon on a tint of its own. Every size, tone and outline is in the controls.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import IconMark from './IconMark';
import type { IconMarkShape, IconMarkSize, IconMarkTone } from './IconMark';

// The four sizes, smallest first, for the size control.
const SIZES: IconMarkSize[] = ['s', 'm', 'l', 'xl'];

// The tones, for the tone control.
const TONES: IconMarkTone[] = ['default', 'muted', 'yellow', 'green', 'orange', 'red'];

// The two outlines, for the shape control.
const SHAPES: IconMarkShape[] = ['circle', 'square'];

const meta: Meta<typeof IconMark> = {
	title: 'Basics/IconMark',
	component: IconMark,
	parameters: {
		docs: {
			description: {
				component: 'One icon on a tint of its own, in a circle or a rounded square, beside or above the words it stands for. The size, the tint and the outline are data: `size`, `tone` and `shape`.',
			},
		},
	},
	argTypes: {
		size: {
			control: 'inline-radio',
			options: SIZES,
		},
		tone: {
			control: 'inline-radio',
			options: TONES,
		},
		shape: {
			control: 'inline-radio',
			options: SHAPES,
		},
	},
};

export default meta;

type Story = StoryObj<typeof IconMark>;

export const Default: Story = {
	args: {
		icon: 'check',
		size: 'm',
		tone: 'green',
		shape: 'circle',
	},
};
