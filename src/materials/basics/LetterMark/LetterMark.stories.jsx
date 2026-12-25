import LetterMark from './LetterMark';
import { LETTER_MARK_TONES } from './letterMarkTones';

// Every size, smallest first, for the size control.
const SIZES = [32, 40, 48, 52, 56];

const meta = {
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

export const Default = {
	args: {
		value: 'DCC',
		tone: 'plum',
		size: 40,
	},
};

export const Logo = {
	args: {
		value: 'DAC',
		tone: 'plum',
		src: '/media/dac-logo-cutout.svg',
		size: 56,
	},
};
