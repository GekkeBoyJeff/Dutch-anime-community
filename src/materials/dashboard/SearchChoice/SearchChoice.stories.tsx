// Storybook stories for SearchChoice: a search that found three members, one of them chosen and one already taken
// (Default), one that found nobody (None), and a row above the choices to make a new one (WithAction).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import SearchChoice from './SearchChoice';

const meta: Meta<typeof SearchChoice> = {
	title: 'Dashboard/SearchChoice',
	component: SearchChoice,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'A search with what it found as choices under it, to choose one of; a line when it found nothing, an error with a retry when it failed, and a row to make something that is not there yet.',
			},
		},
	},
	argTypes: {
		status: {
			control: 'inline-radio',
			options: [undefined, 'none', 'failed'],
		},
	},
	args: {
		noneText: 'Niemand gevonden.',
		failedText: 'De leden zijn niet geladen.',
		onQueryChange: fn(),
		onValueChange: fn(),
		onRetry: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof SearchChoice>;

export const Default: Story = {
	args: {
		label: 'Wie',
		placeholder: 'Zoek op naam',
		query: 'sa',
		value: '12',
		items: [
			{
				value: '12',
				label: 'Sanne de Vries',
				description: 'Yakuza',
			},
			{
				value: '31',
				label: 'Sam Jansen',
				description: 'Staat al in de staff',
				disabled: true,
			},
			{
				value: '47',
				label: 'Saskia Bakker',
				description: 'Trial yakuza',
			},
		],
	},
};

export const None: Story = {
	args: {
		...Default.args,
		query: 'xyz',
		items: [],
		status: 'none',
	},
};

export const WithAction: Story = {
	args: {
		...Default.args,
		action: {
			title: 'Nieuwe conventie',
			sub: 'Een con waar DAC nog niet heen ging',
			mark: { icon: 'plus' },
			onClick: fn(),
		},
	},
};
