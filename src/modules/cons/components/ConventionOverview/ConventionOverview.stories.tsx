// Storybook stories for ConventionOverview: the "Overzicht" of a convention with its next edition and its files, what was
// agreed, who at DAC keeps the contact, three people at the con, each opening their contact, the numbers of its last
// edition and its newest mail, as someone who may change Cons sees it (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import type { LoadedConvention } from '@/modules/cons/data/conventions';

import ConventionOverview from './ConventionOverview';

// Next year, so the edition then is still to come whenever the story is opened.
const NEXT_YEAR = new Date().getFullYear() + 1;

// A convention as its page loads it: two editions with their numbers, three people at the con and a member of DAC, what
// was agreed, nothing in Informatie yet, three documents, and its mail: two in a mailbox the signed-in member holds, and
// one in a mailbox they do not.
export const LOADED_CONVENTION: LoadedConvention = {
	convention: {
		id: 1,
		name: 'Dutch Comic Con',
		short_name: 'DCC',
		colour: 'plum',
		logo_path: null,
		has_stand: true,
		has_events: true,
		place: 'Jaarbeurs Utrecht',
		address: 'Jaarbeursplein 6, Utrecht',
		editions_per_year: 2,
		website: 'dutchcomiccon.com',
		contact_member_id: 1,
		created_at: '2026-01-10T12:00:00Z',
	},
	contact: {
		name: 'Name Surname',
	},
	editions: [
		{
			eventId: 11,
			name: `Winter ${NEXT_YEAR - 2}`,
			days: '12 – 13 december',
			startsAt: `${NEXT_YEAR - 2}-12-12T08:00:00Z`,
			endsAt: `${NEXT_YEAR - 2}-12-13T17:00:00Z`,
			isPast: true,
			stand: 'F12',
			numbers: {
				staffCount: 10,
				scannedMembers: 601,
				costsCents: 54500,
			},
		},
		{
			eventId: 12,
			name: `Zomer ${NEXT_YEAR}`,
			days: '12 – 13 juni',
			startsAt: `${NEXT_YEAR}-06-12T08:00:00Z`,
			endsAt: `${NEXT_YEAR}-06-13T17:00:00Z`,
			isPast: false,
			stand: 'F12',
			numbers: {
				staffCount: 9,
				scannedMembers: 0,
			},
		},
	],
	nextEdition: {
		eventId: 12,
		name: `Zomer ${NEXT_YEAR}`,
		days: '12 – 13 juni',
		startsAt: `${NEXT_YEAR}-06-12T08:00:00Z`,
		endsAt: `${NEXT_YEAR}-06-13T17:00:00Z`,
		isPast: false,
		stand: 'F12',
		numbers: {
			staffCount: 9,
			scannedMembers: 0,
		},
	},
	people: [
		{
			id: 1,
			name: 'Name Surname',
			role: 'Standhouders',
			organisation: 'Jaarbeurs',
			email: 'events@example.com',
			phone: '030 123 45 67',
			note: 'Over de stand, stroom en de opbouw',
			createdAt: '2026-10-03T12:00:00Z',
			addedBy: {
				name: 'Name Surname',
			},
		},
		{
			id: 2,
			name: 'Another Name',
			role: 'Programma en panels',
			organisation: 'Dutch Comic Con',
			email: 'programma@example.com',
			phone: '06 12 34 56 78',
			note: 'Belt liever dan dat ze mailt',
			createdAt: '2026-10-04T12:00:00Z',
			addedBy: {
				name: 'Name Surname',
			},
		},
		{
			id: 4,
			name: 'Facturen',
			role: 'Facturen',
			organisation: 'Easyfairs',
			email: 'facturen@example.com',
			note: 'Factuurnummer altijd vermelden',
			createdAt: '2026-10-06T12:00:00Z',
		},
	],
	members: [
		{
			id: 3,
			memberId: 2,
			name: 'Other Name',
			role: 'Panels en facturen',
		},
	],
	agreements: [
		{
			id: 2,
			text: 'Gebeld: stroom bestellen kan tot 16 december, daarna kost het het dubbele.',
			createdAt: '2026-12-04T15:00:00Z',
			writer: {
				name: 'Name Surname',
			},
		},
		{
			id: 1,
			text: 'Stand F12 aangemeld; halve prijs blijft, als we weer twee panels geven.',
			createdAt: '2026-12-02T11:00:00Z',
			writer: {
				name: 'Other Name',
			},
		},
	],
	practicalParts: [],
	documents: [
		{
			id: 3,
			eventId: 12,
			name: `Handleiding standhouders ${NEXT_YEAR}.pdf`,
			storagePath: '12/handleiding.pdf',
			sizeBytes: 2400000,
			isForStaff: true,
			createdAt: '2026-12-04T10:00:00Z',
			uploadedBy: {
				name: 'Name Surname',
			},
		},
		{
			id: 2,
			eventId: 12,
			name: 'Plattegrond hal 7.pdf',
			storagePath: '12/plattegrond.pdf',
			sizeBytes: 880000,
			isForStaff: true,
			createdAt: '2026-12-04T09:00:00Z',
			uploadedBy: {
				name: 'Name Surname',
			},
		},
		{
			id: 1,
			eventId: 11,
			name: 'Factuur standplaats.pdf',
			storagePath: '11/factuur.pdf',
			sizeBytes: 96000,
			isForStaff: false,
			createdAt: '2026-11-18T09:00:00Z',
			uploadedBy: {
				name: 'Other Name',
			},
		},
	],
	mail: [
		{
			key: '21',
			avatar: { name: 'Name Surname' },
			title: 'Name Surname',
			sub: 'Standhuur F12, Comic Con zomer · Ja, vrijdag vanaf 14:00. Meld je bij de ingang van Hal 7.',
			url: '/dashboard/berichten/mail/?id=21',
			tag: {
				value: 'info',
				icon: 'at-sign',
			},
			value: 'Vandaag',
			trailingIcon: 'chevron-right',
		},
		{
			key: '22',
			avatar: { name: 'Facturen' },
			title: 'Facturen',
			sub: 'Factuur standplaats winter · In de bijlage de factuur voor stand F12 in december.',
			url: '/dashboard/berichten/mail/?id=22',
			tag: {
				value: 'info',
				icon: 'at-sign',
			},
			value: '18 nov',
			trailingIcon: 'chevron-right',
		},
		{
			key: '23',
			avatar: { name: 'Another Name' },
			title: 'Another Name',
			sub: 'Panels aanmelden voor de zomer',
			tag: {
				value: 'cons',
				icon: 'at-sign',
			},
			value: '28 okt',
		},
	],
	mailAddresses: ['@jaarbeurs.nl'],
};

const meta: Meta<typeof ConventionOverview> = {
	title: 'Dashboard/Cons/ConventionOverview',
	component: ConventionOverview,
	excludeStories: ['LOADED_CONVENTION'],
	parameters: {
		layout: 'padded',
		dashboard: true,
		docs: {
			description: {
				component: 'The "Overzicht" of a convention: its next edition with the files of that edition and what was agreed last, and beside them who at DAC keeps the contact, for whoever may change Cons the people at the con, each opening their contact, with a button to mail and to call them, what the system counted of the last edition that is over, and for whoever may change Cons its newest mail, which opens in Berichten › Mail for whoever may read its mailbox. The sections stand without cards, the side ones beyond a line; on a phone only the next edition, the people at the con and the files show, in that order.',
			},
		},
	},
	args: {
		convention: LOADED_CONVENTION,
	},
};

export default meta;

type Story = StoryObj<typeof ConventionOverview>;

export const Default: Story = {};
