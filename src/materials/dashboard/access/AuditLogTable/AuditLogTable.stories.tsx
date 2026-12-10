// Storybook stories for AuditLogTable: the steps of every module with a column "Module", as "Beheer › Logboek" shows
// them (Default), and the moderation steps without it, as "Leden › Logboek" shows them (WithoutModule).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import AuditLogTable from './AuditLogTable';

const meta: Meta<typeof AuditLogTable> = {
	title: 'Dashboard/Access/AuditLogTable',
	component: AuditLogTable,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The steps of the audit log as a table: when, who did it and what, and the module of each step when the steps carry one. Without steps it says that the log is empty, or that the search found nothing.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof AuditLogTable>;

export const Default: Story = {
	args: {
		search: '',
		items: [
			{
				id: 412,
				createdAt: '2026-12-08T14:12:00Z',
				who: 'Name Surname (@name_surname)',
				what: 'Gaf Other Name (@other_name) de interne rol Redacteur',
				module: 'Beheer',
			},
			{
				id: 411,
				createdAt: '2026-12-08T09:40:00Z',
				who: 'Other Name (@other_name)',
				what: 'Rode warn voor Third Name (@third_name) · ticket-0418',
				module: 'Leden',
			},
			{
				id: 410,
				createdAt: '2026-12-07T19:05:00Z',
				who: 'Name Surname (@name_surname)',
				what: 'Declaratie van Other Name (@other_name) uitbetaald · € 24,50',
				module: 'Geld',
			},
			{
				id: 409,
				createdAt: '2026-12-06T11:30:00Z',
				who: 'Name Surname (@name_surname)',
				what: 'Verstuurde de enquête Wat wil je volgend jaar doen?',
				module: 'Inhoud',
			},
			{
				id: 408,
				createdAt: '2026-12-05T08:00:00Z',
				who: 'Other Name (@other_name)',
				what: 'Publiceerde Dutch Comic Con winter',
				module: 'Evenementen',
			},
		],
	},
};

export const WithoutModule: Story = {
	args: {
		search: '',
		items: [
			{
				id: 411,
				createdAt: '2026-12-08T09:40:00Z',
				who: 'Other Name (@other_name)',
				what: 'Rode warn voor Third Name (@third_name) · ticket-0418',
			},
			{
				id: 407,
				createdAt: '2026-12-04T16:20:00Z',
				who: 'Amelia',
				what: 'Ban van Fourth Name (@fourth_name) opgeheven',
			},
			{
				id: 405,
				createdAt: '2026-12-03T10:15:00Z',
				who: 'Name Surname (@name_surname)',
				what: 'Koppeling Third Name (@third_name) en Fifth Name (@fifth_name) · zelfde persoon',
			},
		],
	},
};
