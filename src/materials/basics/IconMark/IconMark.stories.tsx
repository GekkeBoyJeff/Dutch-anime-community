import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import IconMark, { ICON_MARK_TONES } from './IconMark';
import type { IconMarkShape, IconMarkSize } from './IconMark';

// The five sizes, smallest first, for the size control.
const SIZES: IconMarkSize[] = ['xs', 's', 'm', 'l', 'xl'];

// The two outlines, for the shape control.
const SHAPES: IconMarkShape[] = ['circle', 'square'];

const meta: Meta<typeof IconMark> = {
	title: 'Basics/IconMark',
	component: IconMark,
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

export const Value: Story = {
	args: {
		value: 1,
		size: 'xs',
		tone: 'purple',
		shape: 'square',
	},
};
