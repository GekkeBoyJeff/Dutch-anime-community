// Storybook stories for ConventionOverview: the "Overzicht" of a convention with its next edition, what was agreed, who
// at DAC keeps the contact and two people at the con (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import type { LoadedConvention } from '@/data/cons/conventions';

import ConventionOverview from './ConventionOverview';

// Next year, so the edition then is still to come whenever the story is opened.
const NEXT_YEAR = new Date().getFullYear() + 1;

// A convention as its page loads it: two editions, the people around it and what was agreed.
export const LOADED_CONVENTION: LoadedConvention = {
	convention: {
		id: 1,
		name: 'Dutch Comic Con',
		kind: 'sales',
		place: 'Jaarbeurs Utrecht',
		address: 'Jaarbeursplein 6, Utrecht',
		editions_per_year: 2,
		website: 'dutchcomiccon.com',
		contact_member_id: 1,
		mail_addresses: ['@jaarbeurs.nl'],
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
			stand: 'F12',
		},
		{
			eventId: 12,
			name: `Zomer ${NEXT_YEAR}`,
			days: '12 – 13 juni',
			startsAt: `${NEXT_YEAR}-06-12T08:00:00Z`,
			endsAt: `${NEXT_YEAR}-06-13T17:00:00Z`,
			stand: 'F12',
		},
	],
	nextEdition: {
		eventId: 12,
		name: `Zomer ${NEXT_YEAR}`,
		days: '12 – 13 juni',
		startsAt: `${NEXT_YEAR}-06-12T08:00:00Z`,
		endsAt: `${NEXT_YEAR}-06-13T17:00:00Z`,
		stand: 'F12',
	},
	contacts: [
		{
			id: 1,
			convention_id: 1,
			member_id: null,
			name: 'Name Surname',
			role: 'Standhouders',
			organisation: 'Jaarbeurs',
			email: 'events@example.com',
			phone: '030 123 45 67',
			note: null,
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
};

const meta: Meta<typeof ConventionOverview> = {
	title: 'Dashboard/Cons/ConventionOverview',
	component: ConventionOverview,
	excludeStories: ['LOADED_CONVENTION'],
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The "Overzicht" of a convention: its next edition and what was agreed last, and beside them who at DAC keeps the contact and the people at the con, each with a button to call or mail them.',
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
