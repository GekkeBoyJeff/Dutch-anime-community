import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import AuditLogTable from './AuditLogTable';

const meta: Meta<typeof AuditLogTable> = {
	title: 'Dashboard/Access/AuditLogTable',
	component: AuditLogTable,
};

export default meta;

type Story = StoryObj<typeof AuditLogTable>;

export const Default: Story = {
	args: {
		filters: {
			items: [
				{
					value: 'manage',
					label: 'Beheer',
				},
				{
					value: 'members',
					label: 'Leden',
				},
				{
					value: 'money',
					label: 'Geld',
				},
				{
					value: 'events',
					label: 'Evenementen',
				},
				{
					value: 'content',
					label: 'Inhoud',
				},
			],
			ariaLabel: 'Welke module',
		},
		items: [
			{
				id: 412,
				createdAt: '2026-12-08T14:12:00Z',
				who: 'Name Surname (@name_surname)',
				what: 'Gaf Other Name (@other_name) de interne rol Redacteur',
				module: 'Beheer',
				filter: 'manage',
			},
			{
				id: 411,
				createdAt: '2026-12-08T09:40:00Z',
				who: 'Other Name (@other_name)',
				what: 'Rode warn voor Third Name (@third_name)',
				module: 'Leden',
				filter: 'members',
			},
			{
				id: 410,
				createdAt: '2026-12-07T19:05:00Z',
				who: 'Name Surname (@name_surname)',
				what: 'Declaratie van Other Name (@other_name) uitbetaald · € 24,50',
				module: 'Geld',
				filter: 'money',
			},
			{
				id: 409,
				createdAt: '2026-12-06T11:30:00Z',
				who: 'Name Surname (@name_surname)',
				what: 'Verstuurde de enquête Wat wil je volgend jaar doen?',
				module: 'Inhoud',
				filter: 'content',
			},
			{
				id: 408,
				createdAt: '2026-12-05T08:00:00Z',
				who: 'Other Name (@other_name)',
				what: 'Publiceerde Dutch Comic Con winter',
				module: 'Evenementen',
				filter: 'events',
			},
		],
	},
};

export const WithoutModule: Story = {
	args: {
		filters: {
			items: [
				{
					value: 'warns',
					label: 'Warns',
				},
				{
					value: 'bans',
					label: 'Bans',
				},
				{
					value: 'links',
					label: 'Koppelingen',
				},
			],
			ariaLabel: 'Welke stappen',
		},
		items: [
			{
				id: 411,
				createdAt: '2026-12-08T09:40:00Z',
				who: 'Other Name (@other_name)',
				what: 'Rode warn voor Third Name (@third_name)',
				filter: 'warns',
			},
			{
				id: 407,
				createdAt: '2026-12-04T16:20:00Z',
				who: 'Amelia',
				what: 'Ban van Fourth Name (@fourth_name) opgeheven',
				filter: 'bans',
			},
			{
				id: 405,
				createdAt: '2026-12-03T10:15:00Z',
				who: 'Name Surname (@name_surname)',
				what: 'Koppeling Third Name (@third_name) en Fifth Name (@fifth_name) · zelfde persoon',
				filter: 'links',
			},
		],
	},
};
