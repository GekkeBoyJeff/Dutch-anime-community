// Storybook stories for FilterBar: filters with a search (Default), filters only (FiltersOnly), a mailbox choice before
// them (WithChoice) and a button at the end (WithAction).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import FilterBar from './FilterBar';

const meta: Meta<typeof FilterBar> = {
	title: 'Dashboard/FilterBar',
	component: FilterBar,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The row above a dashboard list or overview that chooses what it shows: a choice, the filters with their counts, a search and one button. On a phone the search comes first at full width; from a tablet up the filters stand on the left and the search on the right.',
			},
		},
	},
	args: {
		filters: {
			ariaLabel: 'Welke leden',
			value: 'all',
			onValueChange: fn(),
			items: [
				{
					value: 'all',
					label: 'Alles',
					count: 15,
				},
				{
					value: 'staff',
					label: 'Staff',
					count: 10,
				},
				{
					value: 'warned',
					label: 'Met warn',
					count: 3,
				},
			],
		},
		search: {
			value: '',
			placeholder: 'Naam of Discord-naam',
			ariaLabel: 'Zoek een lid op naam of Discord-naam',
			onValueChange: fn(),
		},
	},
};

export default meta;

type Story = StoryObj<typeof FilterBar>;

export const Default: Story = {};

export const FiltersOnly: Story = {
	args: {
		search: undefined,
		filters: {
			ariaLabel: 'Declaraties',
			value: 'open',
			onValueChange: fn(),
			items: [
				{
					value: 'open',
					label: 'Open',
					count: 3,
				},
				{
					value: 'approved',
					label: 'Te betalen',
					count: 2,
				},
				{
					value: 'paid',
					label: 'Uitbetaald',
					count: 7,
				},
			],
		},
	},
};

export const WithChoice: Story = {
	args: {
		choice: {
			ariaLabel: 'Welke mailbox',
			value: 'all',
			onValueChange: fn(),
			items: [
				{
					value: 'all',
					label: 'Alle mailboxen',
				},
				{
					value: 'contact',
					label: 'contact@example.com',
				},
			],
		},
		search: {
			value: '',
			placeholder: 'Zoek in de mail',
			ariaLabel: 'Zoek in de mail',
			onValueChange: fn(),
		},
	},
};

export const WithAction: Story = {
	args: {
		action: {
			value: 'Staff toevoegen',
			variant: 'outline',
			icon: 'plus',
			onClick: fn(),
		},
		search: {
			value: '',
			placeholder: 'Zoek in de staff',
			ariaLabel: 'Zoek in de staff',
			onValueChange: fn(),
		},
	},
};
