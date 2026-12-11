// Storybook stories for DossierPage: the dossier of Third Member on each of its tabs, "Overzicht" (Default),
// "Notities" (Notes), "Tickets" (Tickets) and "Koppelingen" (Links), a member who does not exist (Missing), and the
// dossier when loading fails (Failed). Mock Service Worker answers the member, their warns, bans, notes, links and
// tickets, and the search "Met wie" of "Koppeling toevoegen".

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import DossierPage from './DossierPage';

// The member of the dossier as the members table gives it. The story dashboard is member 1, so this dossier is someone
// else's and offers "Ban" and "Warn geven".
const MEMBER = {
	id: 3,
	discord_id: '300000000000000003',
	display_name: null,
	discord_name: 'Third Member',
	discord_handle: 'thirdmember',
	discord_avatar_url: null,
	rank: 'member',
	in_server: true,
	joined_at: '2023-01-20T12:00:00Z',
	created_at: '2023-01-20T12:00:00Z',
	last_seen_at: '2026-12-09T20:15:00Z',
};

// The same member and Fourth Member with the columns a link shows of a member.
const THIRD_MEMBER = {
	id: 3,
	display_name: null,
	discord_name: 'Third Member',
	discord_handle: 'thirdmember',
	discord_avatar_url: null,
	in_server: true,
};

const FOURTH_MEMBER = {
	id: 4,
	display_name: null,
	discord_name: 'Fourth Member',
	discord_handle: 'fourthmember',
	discord_avatar_url: null,
	in_server: false,
};

// The members "Met wie" finds.
const FOUND_MEMBERS = [
	FOURTH_MEMBER,
	{
		id: 2,
		display_name: 'Second',
		discord_name: 'Second Member',
		discord_handle: 'secondmember',
		discord_avatar_url: null,
		in_server: true,
	},
];

// A yellow warn that counts, and a red one that was revoked.
const WARNS = [
	{
		id: 12,
		colour: 'yellow',
		reason: 'Spoilers zonder spoilertag',
		created_at: '2026-11-10T21:45:00Z',
		counts_until: '2099-01-01T00:00:00Z',
		is_combined: false,
		merged_into: null,
		revoked_at: null,
		revoke_reason: null,
		giver: {
			display_name: null,
			discord_name: 'Name Surname',
		},
		ticket: { number: 'ticket-0412' },
	},
	{
		id: 7,
		colour: 'red',
		reason: 'Schelden in #algemeen',
		created_at: '2026-04-03T19:20:00Z',
		counts_until: '2099-01-01T00:00:00Z',
		is_combined: false,
		merged_into: null,
		revoked_at: '2026-04-04T10:00:00Z',
		revoke_reason: 'Het was een ander lid',
		giver: {
			display_name: 'Second',
			discord_name: 'Second Member',
		},
		ticket: null,
	},
];

// A ban that was lifted.
const BANS = [
	{
		id: 2,
		reason: 'Spam in meerdere kanalen',
		created_at: '2026-02-14T16:00:00Z',
		lifted_at: '2026-03-01T12:00:00Z',
		also_in_discord: true,
		banner: {
			display_name: null,
			discord_name: 'Name Surname',
		},
		ticket: null,
	},
];

// A note, and one that was removed: the oyabun of the story sees it under "Gearchiveerd".
const NOTES = [
	{
		id: 21,
		body: 'Reageert goed op een DM. Eerst rustig aanspreken voordat er een warn komt.',
		created_at: '2026-11-12T10:30:00Z',
		written_by: 2,
		archived_at: null,
		writer: {
			display_name: 'Second',
			discord_name: 'Second Member',
		},
		archiver: null,
	},
	{
		id: 18,
		body: 'Zelfde notitie als hierboven, per ongeluk twee keer opgeslagen.',
		created_at: '2026-11-12T10:29:00Z',
		written_by: 2,
		archived_at: '2026-11-12T10:35:00Z',
		writer: {
			display_name: 'Second',
			discord_name: 'Second Member',
		},
		archiver: {
			display_name: 'Second',
			discord_name: 'Second Member',
		},
	},
];

// A link with Fourth Member, as the link table gives it with both members.
const LINKS = [
	{
		id: 5,
		kind: 'fight',
		note: 'Ruzie over spoilers in #anime-talk. Niet samen in een voice-kanaal zetten.',
		created_at: '2026-11-10T22:00:00Z',
		member_id: 3,
		first: THIRD_MEMBER,
		second: FOURTH_MEMBER,
		adder: {
			display_name: null,
			discord_name: 'Name Surname',
		},
		ticket: { number: 'ticket-0412' },
	},
];

// The two tickets the member was in, each with who was in it.
const TICKET_PARTICIPATIONS = [
	{
		ticket: {
			id: 412,
			number: 'ticket-0412',
			subject: 'Spoilers in #anime-talk',
			closed_at: '2026-11-10T21:40:00Z',
			closed_by_name: 'Name Surname',
			closed_by_discord_id: '100000000000000001',
			ticket_participants: [
				{
					discord_id: '100000000000000001',
					name: 'Name Surname',
					avatar_url: null,
				},
				{
					discord_id: '300000000000000003',
					name: 'Third Member',
					avatar_url: null,
				},
				{
					discord_id: '400000000000000004',
					name: 'Fourth Member',
					avatar_url: null,
				},
			],
			message_count: 6,
		},
	},
	{
		ticket: {
			id: 388,
			number: 'ticket-0388',
			subject: 'Vraag over de meetup in Utrecht',
			closed_at: '2026-09-18T14:05:00Z',
			closed_by_name: 'Second Member',
			closed_by_discord_id: '200000000000000002',
			ticket_participants: [
				{
					discord_id: '200000000000000002',
					name: 'Second Member',
					avatar_url: null,
				},
				{
					discord_id: '300000000000000003',
					name: 'Third Member',
					avatar_url: null,
				},
			],
			message_count: 4,
		},
	},
];

const meta: Meta<typeof DossierPage> = {
	title: 'Dashboard/Members/DossierPage',
	component: DossierPage,
	parameters: {
		layout: 'padded',
		dashboard: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/leden/lid/',
				query: { id: '3' },
			},
		},
		msw: [
			// The members table answers twice: the member of the dossier (id=eq.3), and the search "Met wie", which leaves
			// that member out (id=neq.3).
			http.get('*/rest/v1/members', ({ request }) => {
				const isDossierMember = new URL(request.url).searchParams.get('id') === 'eq.3';

				return HttpResponse.json(isDossierMember ? [MEMBER] : FOUND_MEMBERS);
			}),
			http.get('*/rest/v1/warns', () => HttpResponse.json(WARNS)),
			http.get('*/rest/v1/bans', () => HttpResponse.json(BANS)),
			http.get('*/rest/v1/member_notes', () => HttpResponse.json(NOTES)),
			http.get('*/rest/v1/member_links', () => HttpResponse.json(LINKS)),
			http.get('*/rest/v1/ticket_participants', () => HttpResponse.json(TICKET_PARTICIPATIONS)),
		],
		docs: {
			description: {
				component: 'A member\'s dossier: where they stand (yellow and red warns, a ban), their details and their history, with tabs for the notes, the tickets they were in and the links. "Warn geven" and "Ban" open their dialogs; after a warn that makes a second red, the ban dialog opens by itself.',
			},
			story: {
				inline: false,
				height: '52rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof DossierPage>;

export const Default: Story = {};

export const Notes: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: {
					id: '3',
					deel: 'notities',
				},
			},
		},
	},
};

export const Tickets: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: {
					id: '3',
					deel: 'tickets',
				},
			},
		},
	},
};

export const Links: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: {
					id: '3',
					deel: 'koppelingen',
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
			http.get('*/rest/v1/members', () => HttpResponse.json([])),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
