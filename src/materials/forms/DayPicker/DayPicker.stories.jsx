import { fn } from 'storybook/test';

import DayPicker from './DayPicker';

const meta = {
	title: 'Forms/DayPicker',
	component: DayPicker,
	args: {
		value: ['2027-12-11', '2027-12-12'],
		mode: 'stretch',
		ariaLabel: 'Welke dagen?',
		onValueChange: fn(),
	},
};

export default meta;

export const Default = {};

export const Day = {
	args: {
		value: ['2027-12-07'],
		mode: 'day',
		marked: ['2027-12-11', '2027-12-12'],
		min: '2027-12-01',
		max: '2027-12-10',
		ariaLabel: 'Inschrijven kan tot',
	},
};
