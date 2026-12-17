// Storybook stories for FilterMenu: nothing chosen yet (Default), and one mailbox chosen, which the button counts and
// which stands as a short chip under it with "Wissen" beside it (Chosen). `open` shows the choices: the search over
// them, the sections with their counts and "Filter wissen"; on a phone a sheet without the search, which the page
// opens with a button of its own.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import FilterMenu from './FilterMenu';

const meta: Meta<typeof FilterMenu> = {
	title: 'Dashboard/FilterMenu',
	component: FilterMenu,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The "Filter" button above a dashboard list and the choices it opens: a search over them, the choices in sections with how many rows each matches, and "Filter wissen". The button counts the chosen ones, and under it each stands as a chip (`chip`, or its label) that takes it off again. On a phone the page opens it with a round button beside its title, and the choices open as a sheet without the search, whose button says how many rows they leave.',
			},
		},
	},
	args: {
		open: false,
		onOpenChange: fn(),
		searchPlaceholder: 'Zoek een mailbox of onderwerp',
		resultCount: 9,
		value: [],
		onValueChange: fn(),
		sections: [
			{
				heading: 'Mailbox',
				items: [
					{
						value: 'mailbox-1',
						label: 'info@example.com',
						chip: 'info@',
						detail: '6',
					},
					{
						value: 'mailbox-2',
						label: 'cons@example.com',
						chip: 'cons@',
						detail: '2',
					},
				],
			},
			{
				heading: 'Onderwerp',
				items: [
					{
						value: 'cons',
						label: 'Cons',
						detail: '3',
					},
					{
						value: 'partners',
						label: 'Partners',
						detail: '3',
					},
					{
						value: 'none',
						label: 'Zonder onderwerp',
						detail: '2',
					},
				],
			},
			{
				heading: 'Laat alleen zien',
				items: [
					{
						value: 'unread',
						label: 'Ongelezen',
						detail: '2',
					},
					{
						value: 'files',
						label: 'Met een bestand',
						detail: '3',
					},
				],
			},
		],
	},
};

export default meta;

type Story = StoryObj<typeof FilterMenu>;

export const Default: Story = {};

export const Chosen: Story = {
	args: {
		value: ['mailbox-1'],
		resultCount: 6,
	},
};
