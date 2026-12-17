// Storybook stories for FilterMenu: nothing chosen yet (Default), and one mailbox chosen, which stands as a chip under
// the button with "Wissen" beside it (Chosen). The button opens the choices: the sections with their counts and the
// search over them.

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
				component: 'The "Filter" button above a dashboard list and the choices it opens: a search over them, the choices in sections with how many rows each matches, and "Filter wissen". Under the button each chosen one stands as a chip that takes it off again. On a phone the choices open as a sheet whose button says how many rows they leave.',
			},
		},
	},
	args: {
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
						detail: '6',
					},
					{
						value: 'mailbox-2',
						label: 'cons@example.com',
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
