// Storybook stories for ConventionPage: one convention with its next edition, two people at the con, a member of DAC,
// what was agreed and three parts of Praktisch, as its tables answer, on its "Overzicht" (Default), its tab "Contacten"
// (Contacts) and its tab "Praktisch" (Practical); a convention that does not exist (Missing), and when loading fails
// (Failed). Mock Service Worker answers the page's requests, who may keep the contact, for "Aanpassen" and "Iemand van
// DAC", a line written down under "Wat er is afgesproken", and "Opslaan" on Praktisch.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { CONS_PEOPLE, CONVENTIONS } from '@/materials/dashboard/cons/ConsPage/ConsPage.stories';

import ConventionPage from './ConventionPage';

// The people around the convention, as convention_contacts gives them: two at the con and one member of DAC.
const CONTACTS = [
	{
		id: 1,
		convention_id: 1,
		member_id: null,
		name: 'Name Surname',
		role: 'Standhouders',
		organisation: 'Jaarbeurs',
		email: 'events@example.com',
		phone: '030 123 45 67',
		note: 'Over de stand, stroom en de opbouw',
		added_by: 1,
		created_at: '2026-10-03T12:00:00Z',
	},
	{
		id: 2,
		convention_id: 1,
		member_id: null,
		name: 'Another Name',
		role: 'Programma en panels',
		organisation: 'Dutch Comic Con',
		email: 'programma@example.com',
		phone: null,
		note: null,
		added_by: 1,
		created_at: '2026-10-04T12:00:00Z',
	},
	{
		id: 3,
		convention_id: 1,
		member_id: 2,
		name: null,
		role: 'Panels en facturen',
		organisation: null,
		email: null,
		phone: null,
		note: null,
		added_by: 1,
		created_at: '2026-10-05T12:00:00Z',
	},
];

// What was agreed, newest first, as convention_agreements gives it.
const AGREEMENTS = [
	{
		id: 2,
		convention_id: 1,
		text: 'Gebeld: stroom bestellen kan tot 16 december, daarna kost het het dubbele.',
		written_by: 1,
		created_at: '2026-12-04T15:00:00Z',
	},
	{
		id: 1,
		convention_id: 1,
		text: 'Stand F12 aangemeld; halve prijs blijft, als we weer twee panels geven.',
		written_by: 2,
		created_at: '2026-12-02T11:00:00Z',
	},
];

// The parts of Praktisch in their order, as convention_practical_parts gives the columns the page asks for.
const PRACTICAL_PARTS = [
	{
		id: 1,
		title: 'Staff en polsbandjes',
		is_for_staff: true,
		facts: [
			{
				label: 'Ingang',
				value: 'Hal 7, ingang voor standhouders aan de noordkant',
			},
			{
				label: 'Polsbandjes',
				value: '6 voor de stand; ophalen bij de infostand tijdens de opbouw',
			},
		],
	},
	{
		id: 2,
		title: 'Parkeren en ov',
		is_for_staff: true,
		facts: [
			{
				label: 'Auto',
				value: 'P1; op beursdagen een parkeerkaart nodig',
			},
			{
				label: 'Trein',
				value: 'Utrecht Centraal, 5 minuten lopen',
			},
		],
	},
	{
		id: 3,
		title: 'Afspraken',
		is_for_staff: false,
		facts: [
			{
				label: 'Stand',
				value: 'Halve prijs, in ruil voor twee panels op zaterdag',
			},
		],
	},
];

// Who may keep the contact, as list_cons_editors() gives them, for "Aanpassen".
const EDITORS = [
	{
		member_id: 1,
		name: 'Name Surname',
	},
	{
		member_id: 2,
		name: 'Other Name',
	},
];

const meta: Meta<typeof ConventionPage> = {
	title: 'Dashboard/Cons/ConventionPage',
	component: ConventionPage,
	parameters: {
		layout: 'padded',
		dashboard: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/cons/conventie/',
				query: { id: '1' },
			},
		},
		msw: [
			http.get('*/rest/v1/conventions', () => HttpResponse.json(CONVENTIONS.filter((convention) => convention.id === 1))),
			http.get('*/rest/v1/convention_contacts', () => HttpResponse.json(CONTACTS)),
			http.get('*/rest/v1/convention_agreements', () => HttpResponse.json(AGREEMENTS)),
			http.get('*/rest/v1/convention_practical_parts', () => HttpResponse.json(PRACTICAL_PARTS)),
			http.post('*/rest/v1/rpc/cons_people', () => HttpResponse.json(CONS_PEOPLE)),
			http.post('*/rest/v1/rpc/list_cons_editors', () => HttpResponse.json(EDITORS)),
			http.post('*/rest/v1/convention_agreements', () => new HttpResponse(null, { status: 201 })),
			http.post('*/rest/v1/rpc/set_convention_practical', () => new HttpResponse(null, { status: 204 })),
		],
		docs: {
			description: {
				component: 'One convention: its kind, place, how often it comes back and its site, with "Aanpassen" and "Verwijderen", and its tabs: the "Overzicht" (the next edition, what was agreed last, who at DAC keeps the contact and the people at the con), "Contacten" (the people at the con, the members of DAC around it and what was agreed, written down there) and "Praktisch" (where the con is and its parts, each marked when the staff reads it, changed all at once under "Aanpassen"). Someone at the con opens over the tab, from its address (&contact=).',
			},
			story: {
				inline: false,
				height: '48rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof ConventionPage>;

export const Default: Story = {};

export const Contacts: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: {
					id: '1',
					deel: 'contacten',
				},
			},
		},
	},
};

export const Practical: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: {
					id: '1',
					deel: 'praktisch',
				},
			},
		},
	},
};

export const Missing: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { id: '99' },
			},
		},
		msw: [
			http.get('*/rest/v1/conventions', () => HttpResponse.json([])),
			http.get('*/rest/v1/convention_contacts', () => HttpResponse.json([])),
			http.get('*/rest/v1/convention_agreements', () => HttpResponse.json([])),
			http.get('*/rest/v1/convention_practical_parts', () => HttpResponse.json([])),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
