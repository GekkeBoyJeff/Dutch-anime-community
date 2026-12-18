// Storybook stories for FilterBar: filters with a search (Default), the filters as a track instead of pills (Track),
// pills and a second set of filters as a track before the search (SecondFilters), filters only (FiltersOnly), a mailbox
// choice before them (WithChoice), a search with a choice of edition beside it and no filters (SearchFirst), a button
// at the end (WithAction) and filters with a line on how the list works before a button (WithHint).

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
				component: 'The row above a dashboard list or overview that chooses what it shows: a choice, the filters with their counts, a second set of filters as a track, a search, a short line on how the list works and one button. On a phone the search comes first at full width; from a tablet up the filters stand on the left and the search, the line and the button on the right. Without filters the search leads, with the choice beside it.',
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

export const Track: Story = {
	args: {
		filters: {
			ariaLabel: 'Bij welk antwoord',
			value: 'all',
			variant: 'track',
			onValueChange: fn(),
			items: [
				{
					value: 'all',
					label: 'Alles',
					count: 11,
				},
				{
					value: '1',
					label: 'Bij een 1',
					count: 4,
				},
				{
					value: '2',
					label: 'Bij een 2',
					count: 7,
				},
			],
		},
		search: {
			value: '',
			placeholder: 'Zoek in de antwoorden',
			ariaLabel: 'Zoek in de antwoorden',
			onValueChange: fn(),
		},
	},
};

export const SecondFilters: Story = {
	args: {
		filters: {
			ariaLabel: 'Waarvoor',
			value: 'all',
			onValueChange: fn(),
			items: [
				{
					value: 'all',
					label: 'Alles',
				},
				{
					value: 'con-winter',
					label: 'Dutch Comic Con winter',
				},
				{
					value: 'meetups',
					label: 'Meetups',
				},
				{
					value: 'general',
					label: 'Algemeen',
				},
			],
		},
		secondFilters: {
			ariaLabel: 'Wie betaalde',
			value: 'all',
			onValueChange: fn(),
			items: [
				{
					value: 'all',
					label: 'Alles',
				},
				{
					value: 'dac',
					label: 'DAC-rekening',
				},
				{
					value: 'claims',
					label: 'Declaraties',
				},
			],
		},
		search: {
			value: '',
			placeholder: 'Zoek een kost',
			ariaLabel: 'Zoek een kost',
			onValueChange: fn(),
		},
	},
};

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

export const SearchFirst: Story = {
	args: {
		filters: undefined,
		choice: {
			variant: 'chip',
			ariaLabel: 'Welke editie',
			value: 'all',
			onValueChange: fn(),
			items: [
				{
					value: 'all',
					label: 'Alle edities',
					icon: 'calendar',
				},
				{
					value: 'summer-2027',
					label: 'Zomer 2027',
					icon: 'calendar',
				},
			],
		},
		search: {
			value: '',
			placeholder: 'Zoek in documenten',
			ariaLabel: 'Zoek in de documenten',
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

export const WithHint: Story = {
	args: {
		search: undefined,
		filters: {
			ariaLabel: 'Welke edities',
			value: 'all',
			onValueChange: fn(),
			items: [
				{
					value: 'all',
					label: 'Alle',
					count: 9,
				},
				{
					value: 'Zomer',
					label: 'Zomer',
					count: 5,
				},
				{
					value: 'Winter',
					label: 'Winter',
					count: 4,
				},
			],
		},
		hint: 'Klik een kop om te sorteren · gescande leden: één keer per lid per dag',
		action: {
			value: 'Bestaande con koppelen',
			variant: 'outline',
			icon: 'link',
			onClick: fn(),
		},
	},
};
