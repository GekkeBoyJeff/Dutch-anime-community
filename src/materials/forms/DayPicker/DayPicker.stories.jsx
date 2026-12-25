import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import DayPicker from './DayPicker';

const meta: Meta<typeof DayPicker> = {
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

type Story = StoryObj<typeof DayPicker>;

export const Default: Story = {};

export const Day: Story = {
	args: {
		value: ['2027-12-07'],
		mode: 'day',
		marked: ['2027-12-11', '2027-12-12'],
		min: '2027-12-01',
		max: '2027-12-10',
		ariaLabel: 'Inschrijven kan tot',
	},
};
