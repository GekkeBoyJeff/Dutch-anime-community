// Storybook stories for ConventionPage: one convention with its next and its last edition and their numbers, two people
// at the con, a member of DAC, what was agreed, three parts of Praktisch, three documents and its mail, as its tables
// and functions answer, on its "Overzicht" (Default), its tab "Contacten" (Contacts), its tab "Praktisch" (Practical),
// its tab "Documenten" (Documents), its tab "Edities" (Editions) and its tab "Mail" (Mail); on a phone, whose four tabs
// end in "Meer", the list under it (More) and someone at the con as a page of their own (ContactOnPhone); a convention that does not exist (Missing), and when loading fails (Failed). Mock Service Worker answers the page's requests, who may keep the
// contact, for "Aanpassen" and "Iemand van DAC", a line written down under "Wat er is afgesproken", "Opslaan" on
// Praktisch, the cons "Bestaande con koppelen" offers (none), "Aanpassen", and "Adres".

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

// The parts of Praktisch in their order, as convention_practical_parts gives the columns the page asks for: the second
// member changed a part for the staff last, the viewer (member 1) the part only Cons reads.
export const PRACTICAL_PARTS = [
	{
		id: 1,
		title: 'Staff en polsbandjes',
		icon: 'door',
		is_for_staff: true,
		updated_at: '2026-12-04T10:00:00Z',
		updated_by: 2,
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
		icon: 'car',
		is_for_staff: true,
		updated_at: '2026-11-20T10:00:00Z',
		updated_by: 1,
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
		icon: 'gem',
		is_for_staff: false,
		updated_at: '2026-12-06T10:00:00Z',
		updated_by: 1,
		facts: [
			{
				label: 'Stand',
				value: 'Halve prijs, in ruil voor twee panels op zaterdag',
			},
		],
	},
];

// The documents of the two editions, newest first, as convention_documents gives them.
export const DOCUMENTS = [
	{
		id: 3,
		event_id: 12,
		name: 'Handleiding standhouders.pdf',
		storage_path: '12/handleiding.pdf',
		size_bytes: 2400000,
		is_for_staff: true,
		uploaded_by: 1,
		created_at: '2026-12-04T10:00:00Z',
	},
	{
		id: 2,
		event_id: 12,
		name: 'Plattegrond hal 7.pdf',
		storage_path: '12/plattegrond.pdf',
		size_bytes: 880000,
		is_for_staff: true,
		uploaded_by: 1,
		created_at: '2026-12-04T09:00:00Z',
	},
	{
		id: 1,
		event_id: 11,
		name: 'Factuur standplaats.pdf',
		storage_path: '11/factuur.pdf',
		size_bytes: 96000,
		is_for_staff: false,
		uploaded_by: 2,
		created_at: '2026-11-18T09:00:00Z',
	},
];

// What the system counts of each edition, as convention_edition_numbers() gives it: the last one is over, the next one
// has its staff and no costs yet.
const EDITION_NUMBERS = [
	{
		event_id: 11,
		staff_count: 10,
		scanned_members: 601,
		costs_cents: 54500,
	},
	{
		event_id: 12,
		staff_count: 9,
		scanned_members: 0,
		costs_cents: null,
	},
];

// The convention's mail, as convention_mail() gives it: two in the mailbox info, which the signed-in member holds, and
// one in cons, which they do not.
const MAIL = [
	{
		conversation_id: 21,
		mailbox_name: 'info',
		contact_name: 'Name Surname',
		contact_address: 'events@example.com',
		subject: 'Standhuur F12, Comic Con zomer',
		last_message_at: '2026-12-12T13:05:00Z',
		preview: 'Ja, vrijdag vanaf 14:00. Meld je bij de ingang van Hal 7.',
		can_open: true,
	},
	{
		conversation_id: 22,
		mailbox_name: 'info',
		contact_name: null,
		contact_address: 'facturen@example.com',
		subject: 'Factuur standplaats winter',
		last_message_at: '2026-11-18T09:30:00Z',
		preview: 'In de bijlage de factuur voor stand F12 in december.',
		can_open: true,
	},
	{
		conversation_id: 23,
		mailbox_name: 'cons',
		contact_name: 'Another Name',
		contact_address: 'programma@example.com',
		subject: 'Panels aanmelden voor de zomer',
		last_message_at: '2026-10-28T15:00:00Z',
		preview: null,
		can_open: false,
	},
];

// The convention's addresses and domains for its mail, as convention_mail_addresses gives the column the page asks for.
const MAIL_ADDRESSES = [
	{
		address: '@jaarbeurs.nl',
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
	// The parts of Praktisch and the documents are shared data, not stories: Praktisch of an edition shows the same.
	excludeStories: ['PRACTICAL_PARTS', 'DOCUMENTS'],
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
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
			http.get('*/rest/v1/convention_documents', () => HttpResponse.json(DOCUMENTS)),
			http.post('*/rest/v1/rpc/convention_mail', () => HttpResponse.json(MAIL)),
			http.get('*/rest/v1/convention_mail_addresses', () => HttpResponse.json(MAIL_ADDRESSES)),
			http.post('*/rest/v1/rpc/cons_people', () => HttpResponse.json(CONS_PEOPLE)),
			http.post('*/rest/v1/rpc/convention_edition_numbers', () => HttpResponse.json(EDITION_NUMBERS)),
			http.post('*/rest/v1/rpc/list_cons_editors', () => HttpResponse.json(EDITORS)),
			http.post('*/rest/v1/convention_agreements', () => new HttpResponse(null, { status: 201 })),
			http.post('*/rest/v1/rpc/set_convention_practical', () => new HttpResponse(null, { status: 204 })),
			http.get('*/rest/v1/con_editions', () => HttpResponse.json([])),
			http.patch('*/rest/v1/conventions', () => new HttpResponse(null, { status: 204 })),
			http.post('*/rest/v1/rpc/set_convention_mail_addresses', () => new HttpResponse(null, { status: 204 })),
		],
		docs: {
			description: {
				component: 'One convention: its kind, place, how often it comes back and its site, with "Aanpassen" (which also holds "Conventie verwijderen") and "Nieuwe editie" (which opens the steps of a new edition), and its tabs: the "Overzicht" (the next edition with its files, what was agreed last, who at DAC keeps the contact, the people at the con, the numbers of the last edition and the newest mail), "Contacten" (the people at the con, the members of DAC around it and what was agreed, written down there), "Praktisch" (where the con is and its parts, each marked when the staff reads it, changed all at once under "Aanpassen"), "Documenten" (the documents of its editions), "Edities" (what the system counts of each edition) and "Mail" (the mail from its addresses and contacts, which opens in Berichten › Mail). A phone has four tabs: the first three and "Meer", a list of the others. Someone at the con opens over the tab from its address (&contact=), on a phone in its place.',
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

export const Documents: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: {
					id: '1',
					deel: 'documenten',
				},
			},
		},
	},
};

export const Editions: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: {
					id: '1',
					deel: 'edities',
				},
			},
		},
	},
};

export const Mail: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: {
					id: '1',
					deel: 'mail',
				},
			},
		},
	},
};

// "Meer" exists on a phone only, so this story opens at that width.
export const More: Story = {
	globals: {
		viewport: {
			value: 'phone',
		},
	},
	parameters: {
		nextjs: {
			navigation: {
				query: {
					id: '1',
					deel: 'meer',
				},
			},
		},
	},
};

// From a tablet up the same address opens the contact over the page (ConventionContactSheet).
export const ContactOnPhone: Story = {
	globals: {
		viewport: {
			value: 'phone',
		},
	},
	parameters: {
		nextjs: {
			navigation: {
				query: {
					id: '1',
					deel: 'contacten',
					contact: '1',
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
			http.post('*/rest/v1/rpc/convention_edition_numbers', () => HttpResponse.json([])),
			http.post('*/rest/v1/rpc/convention_mail', () => HttpResponse.json([])),
			http.get('*/rest/v1/convention_mail_addresses', () => HttpResponse.json([])),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
