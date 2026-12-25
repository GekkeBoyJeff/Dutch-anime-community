import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import FilterMenu from './FilterMenu';

const meta: Meta<typeof FilterMenu> = {
	title: 'Dashboard/FilterMenu',
	component: FilterMenu,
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
