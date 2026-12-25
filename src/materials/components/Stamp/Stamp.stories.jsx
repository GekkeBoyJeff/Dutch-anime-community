import { LETTER_MARK_TONES } from '@/materials/basics/LetterMark/letterMarkTones';

import Stamp from './Stamp';

const meta = {
	title: 'Components/Stamp',
	component: Stamp,
	argTypes: {
		tone: {
			control: 'inline-radio',
			options: LETTER_MARK_TONES,
		},
	},
};

export default meta;

export const Default = {
	args: {
		value: 'DCC',
		text: 'Winter ’25',
		title: 'DCC winter',
		sub: '14 dec 2025',
		tone: 'purple',
	},
};

export const Upcoming = {
	args: {
		label: 'Volgende',
		value: 'DCC',
		text: '21 nov',
		title: 'DCC winter',
		sub: '21 – 22 nov',
		isUpcoming: true,
	},
};

export const Small = {
	args: {
		value: 'DCC',
		text: '’25',
		tone: 'purple',
		size: 's',
	},
};
