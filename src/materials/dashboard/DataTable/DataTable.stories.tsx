// Storybook stories for DataTable: a list of members with their faces (Default), a list of tickets with an icon,
// the faces of who was in it and a ⋯ menu (Tickets), the editions of a con sorted by a heading, with their average
// above them, a chevron at the end of each and pages under them (Editions), and conventions with their short names,
// what DAC does there as tags, a count over the year it began and a chevron at the end of each row (Conventions).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import DataTable from './DataTable';

const meta: Meta<typeof DataTable> = {
	title: 'Dashboard/DataTable',
	component: DataTable,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'A list of records as a table: the header, then one row per item whose name links the whole row. Every cell is data of one kind (a name, text with an optional line under it, a tag or a few, a person or faces), so it looks the same on every page. Below the tablet width the header and the detail columns hide, and the name shows its summary lines. A page may let the headings sort the rows (a chevron marks the column), put a row such as an average above them on the colour of a card, end each row that opens in an icon such as a chevron, and show the rows a page at a time, with which rows show on the left and ‹ and › on the right; it sorts the rows itself.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof DataTable>;

export const Default: Story = {
	args: {
		columns: [
			{
				heading: 'Naam',
			},
			{
				heading: 'Rang',
				isDetail: true,
			},
			{
				heading: 'Status',
			},
			{
				heading: 'Lid sinds',
				isDetail: true,
			},
			{
				heading: 'Laatst gezien',
				isDetail: true,
			},
		],
		items: [
			{
				id: 1,
				cells: [
					{
						kind: 'title',
						value: 'Name Surname',
						url: '/dashboard/leden/lid/?id=1',
						sub: '@name_surname',
						avatar: {},
					},
					{
						kind: 'tag',
						value: 'Yakuza',
						tone: 'purple',
					},
					{
						kind: 'tag',
						value: 'Actief',
						tone: 'good',
					},
					{
						kind: 'text',
						value: 'mrt 2024',
					},
					{
						kind: 'text',
						value: 'Vandaag',
						tone: 'quiet',
					},
				],
			},
			{
				id: 2,
				cells: [
					{
						kind: 'title',
						value: 'Another Long Name Surname',
						url: '/dashboard/leden/lid/?id=2',
						sub: '@another_long_name',
						avatar: {},
					},
					{
						kind: 'tag',
						value: 'Lid',
					},
					{
						kind: 'tag',
						value: 'Gele warn',
						tone: 'yellow',
					},
					{
						kind: 'text',
						value: 'jan 2025',
					},
					{
						kind: 'text',
						value: 'Twee weken geleden',
						tone: 'quiet',
					},
				],
			},
		],
	},
};

export const Tickets: Story = {
	args: {
		columns: [
			{
				heading: 'Ticket',
			},
			{
				heading: 'Mensen',
			},
			{
				heading: 'Gesloten',
				isDetail: true,
			},
			{
				heading: 'Gesloten door',
				isDetail: true,
			},
		],
		items: [
			{
				id: 42,
				cells: [
					{
						kind: 'title',
						value: 'ticket-0042',
						url: '/dashboard/leden/tickets/ticket/?id=42',
						sub: 'Vraag over de stand op Dutch Comic Con winter',
						summary: 'Vraag over de stand op Dutch Comic Con winter · 3 dec',
						icon: 'file',
					},
					{
						kind: 'faces',
						items: [
							{
								alt: 'Name Surname',
							},
							{
								alt: 'Other Name',
							},
						],
					},
					{
						kind: 'text',
						value: '3 dec',
					},
					{
						kind: 'person',
						name: 'Name Surname',
						avatar: {},
					},
				],
				actions: [
					{
						label: 'Verwijderen',
						icon: 'trash',
						isDanger: true,
					},
				],
			},
			{
				id: 41,
				cells: [
					{
						kind: 'title',
						value: 'ticket-0041',
						url: '/dashboard/leden/tickets/ticket/?id=41',
						sub: 'Kort',
						summary: 'Kort · 20 nov',
						icon: 'file',
					},
					{
						kind: 'faces',
						items: [
							{
								alt: 'Third Name',
							},
						],
					},
					{
						kind: 'text',
						value: '20 nov',
					},
					undefined,
				],
			},
		],
	},
};

export const Editions: Story = {
	args: {
		columns: [
			{
				heading: 'Editie',
			},
			{
				heading: 'Staff',
				isDetail: true,
			},
			{
				heading: 'Gescande leden',
				isDetail: true,
			},
			{
				heading: 'Kosten',
				isDetail: true,
				isNowrap: true,
			},
		],
		summaryRow: {
			id: 'average',
			cells: [
				{
					kind: 'title',
					value: 'Gemiddeld',
					sub: '2 edities',
					summary: '2 edities · 12 staff · 570 gescand · € 533,00',
				},
				{
					kind: 'text',
					value: '12',
				},
				{
					kind: 'text',
					value: '570',
				},
				{
					kind: 'text',
					value: '€ 533,00',
				},
			],
		},
		items: [
			{
				id: 3,
				cells: [
					{
						kind: 'title',
						value: 'Zomer 2027',
						url: '/dashboard/evenementen/evenement/?id=3',
						sub: '12 – 13 jun 2027',
						summary: '12 – 13 jun 2027 · 9 staff · Komt eraan',
					},
					{
						kind: 'text',
						value: '9',
					},
					{
						kind: 'tag',
						value: 'Komt eraan',
						tone: 'purple',
					},
					{
						kind: 'text',
						value: '—',
						tone: 'quiet',
					},
				],
			},
			{
				id: 2,
				cells: [
					{
						kind: 'title',
						value: 'Winter 2026',
						url: '/dashboard/evenementen/evenement/?id=2',
						sub: '21 – 22 nov 2026',
						summary: '21 – 22 nov 2026 · 10 staff · 601 gescand · € 545,00',
					},
					{
						kind: 'text',
						value: '10',
					},
					{
						kind: 'text',
						value: '601',
					},
					{
						kind: 'text',
						value: '€ 545,00',
					},
				],
			},
			{
				id: 1,
				cells: [
					{
						kind: 'title',
						value: 'Zomer 2026',
						url: '/dashboard/evenementen/evenement/?id=1',
						sub: '13 – 14 jun 2026',
						summary: '13 – 14 jun 2026 · 14 staff · 538 gescand · € 520,00',
					},
					{
						kind: 'text',
						value: '14',
					},
					{
						kind: 'text',
						value: '538',
					},
					{
						kind: 'text',
						value: '€ 520,00',
					},
				],
			},
		],
		sort: {
			column: 0,
			direction: 'descending',
		},
		onSortChange: fn(),
		pages: {
			page: 1,
			pageSize: 10,
			itemName: 'edities',
			onPageChange: fn(),
		},
		trailingIcon: 'chevron-right',
	},
};

export const Conventions: Story = {
	args: {
		trailingIcon: 'chevron-right',
		columns: [
			{
				heading: 'Conventie',
			},
			{
				heading: 'Wat DAC doet',
				isDetail: true,
			},
			{
				heading: 'Volgende editie',
				isDetail: true,
			},
			{
				heading: 'Edities',
				isDetail: true,
			},
		],
		items: [
			{
				id: 1,
				cells: [
					{
						kind: 'title',
						value: 'Dutch Comic Con',
						url: '/dashboard/cons/conventie/?id=1',
						sub: 'Jaarbeurs Utrecht',
						summary: 'Stand en events · Jaarbeurs Utrecht',
						summaryHighlight: {
							value: 'Zomer 2027 · 12 – 13 juni',
							note: '9 edities',
						},
						letterMark: {
							value: 'DCC',
							tone: 'plum',
						},
					},
					{
						kind: 'tags',
						items: [
							{
								value: 'Stand',
								tone: 'butter',
							},
							{
								value: 'Events',
								tone: 'purple',
							},
						],
					},
					{
						kind: 'text',
						value: 'Zomer 2027 · 12 – 13 juni',
					},
					{
						kind: 'text',
						value: '9 edities',
						sub: 'sinds 2023',
					},
				],
			},
			{
				id: 2,
				cells: [
					{
						kind: 'title',
						value: 'AnimeCon',
						url: '/dashboard/cons/conventie/?id=2',
						sub: 'World Forum, Den Haag',
						summary: 'Events · World Forum, Den Haag',
						summaryHighlight: {
							value: 'Mei 2027 · 7 – 9 mei',
							note: '4 edities',
						},
						letterMark: {
							value: 'AC',
							tone: 'purple',
						},
					},
					{
						kind: 'tags',
						items: [
							{
								value: 'Events',
								tone: 'purple',
							},
						],
					},
					{
						kind: 'text',
						value: 'Mei 2027 · 7 – 9 mei',
					},
					{
						kind: 'text',
						value: '4 edities',
						sub: 'sinds 2023',
					},
				],
			},
		],
	},
};
