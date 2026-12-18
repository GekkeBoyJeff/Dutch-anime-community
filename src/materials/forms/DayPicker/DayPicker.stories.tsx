// Storybook stories for DayPicker: the first and the last day of a con picked (Default), and one day picked with the
// days of the con marked and only the days before the con open, as for the last day to sign up (Day).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import DayPicker from './DayPicker';

const meta: Meta<typeof DayPicker> = {
	title: 'Forms/DayPicker',
	component: DayPicker,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'A month of days to pick from: one day, or the first and the last day of a stretch, with the days in between filled. The arrows change the month; some days can carry a mark, such as the days of a con, and the days outside a range can be closed. It opens on the month of the first day picked, else of the first day marked, else on this month.',
			},
		},
	},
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
