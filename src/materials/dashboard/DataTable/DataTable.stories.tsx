// Storybook stories for DataTable: a list of members with their faces (Default) and a list of tickets with an icon,
// the faces of who was in it and a ⋯ menu (Tickets).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import DataTable from './DataTable';

const meta: Meta<typeof DataTable> = {
	title: 'Dashboard/DataTable',
	component: DataTable,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'A list of records as a table: the header, then one row per item whose name links the whole row. Every cell is data of one kind (a name, text, a tag, a person or faces), so it looks the same on every page. Below the tablet width the header and the detail columns hide, and the name shows its summary line.',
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
