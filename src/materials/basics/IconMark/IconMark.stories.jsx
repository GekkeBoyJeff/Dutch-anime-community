import IconMark from './IconMark';
import { ICON_MARK_TONES } from './iconMarkTones';

// The five sizes, smallest first, for the size control.
const SIZES = [24, 32, 40, 48, 64];

// The two outlines, for the shape control.
const SHAPES = ['circle', 'square'];

const meta = {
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

export const Default = {
	args: {
		icon: 'check',
		size: 40,
		tone: 'green',
		shape: 'circle',
	},
};

export const Value = {
	args: {
		value: 1,
		size: 24,
		tone: 'purple',
		shape: 'square',
	},
};
