// Storybook stories for IconMark: one icon on a tint of its own. Every size, tone and outline is in the controls.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import IconMark, { ICON_MARK_TONES } from './IconMark';
import type { IconMarkShape, IconMarkSize } from './IconMark';

// The four sizes, smallest first, for the size control.
const SIZES: IconMarkSize[] = ['s', 'm', 'l', 'xl'];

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
			options: ICON_MARK_TONES,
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
