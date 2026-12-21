// Storybook stories for EventPage, as the event team sees it: the con of today on each of its tabs, "Overzicht"
// (Default), "Programma" (Programme), "Staff" (Staff), "Rooster" with a request to get out of a block (Roster),
// "Kosten" (Costs), "Na afloop" (AfterCon) and its survey (Survey), and as an edition of Dutch Comic Con on
// "Informatie" (Practical); the full meetup on "Overzicht" (Meetup), on its day with "Kaart scannen" (MeetupToday) and on
// "Aanmeldingen" (Signups); a draft on "Overzicht" (Draft) and "Programma" (DraftProgramme); an event that does not
// exist (Missing); and the page when loading fails (Failed). The story dashboard is on the event team, so a member's own
// view of an event shows in the stories of SignUpCard. Mock Service Worker answers the events, the con with its day,
// staff, roster and packing list, the programme, the people and sign-ups, the costs, the numbers after the con, its
// survey and its convention's Informatie. Never press "Publiceren" in its dialog, or a button that saves on a tab (see
// the stories of each part).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { MILLISECONDS_PER_HOUR } from '@/lib/durations';
import { HOST_SEARCH_ANSWERS } from '@/modules/events/components/AddStaffDialog/AddStaffDialog.stories';
import { AFTER_CON_ANSWERS } from '@/modules/events/components/AfterCon/AfterCon.stories';
import { EDITION_PRACTICAL_ANSWERS } from '@/modules/events/components/ConPractical/ConPractical.stories';
import { COST_ANSWERS, PREVIOUS_CON } from '@/modules/events/components/EventCosts/EventCosts.stories';
import { PROGRAMME } from '@/modules/events/components/ProgrammeCard/ProgrammeCard.stories';
import { ROSTER_REQUEST } from '@/modules/events/components/RosterTab/RosterTab.stories';
import { STAND_FRIEND } from '@/modules/events/components/StaffTab/StaffTab.stories';
import type { LoadedConEdition } from '@/modules/events/data/conEdition';
import { CON_EVENT, CON_TODAY } from '@/modules/start/components/ConDay/ConDay.stories';
import { CON_SURVEY_ANSWERS } from '@/modules/surveys/components/ConSurvey/ConSurvey.stories';
import type { Tables } from '@/types/database.types';

import EventPage from './EventPage';

const THIS_YEAR = new Date().getFullYear();

// The events list, as the events table gives it (every column): a weekly evening that shows at its next time, so it
// stays to come, and a meetup far ahead for the same reason, which asks € 3 at the door. Neither is a con, so no staff
// or roster is asked for, and neither has a photo, so no picture is asked from storage. `as const` keeps each kind and
// status as the word it is, so a story can take the meetup as an event row. Start, a post's settings and the sign-up
// card answer with them too.
export const EVENTS = [
	{
		id: 1,
		name: 'Gamenight',
		slug: 'gamenight',
		kind: 'online',
		status: 'published',
		starts_at: '2026-01-07T20:30:00+01:00',
		ends_at: '2026-01-07T23:00:00+01:00',
		is_weekly: true,
		place: 'Discord',
		photo_path: null,
		short_description: 'Samen spelen in de voice-kanalen.',
		description: null,
		signup_limit: null,
		has_waitlist: false,
		contribution: null,
		contribution_cents: null,
		age_note: null,
		bring_along: null,
		created_at: '2025-12-01T12:00:00Z',
		created_by: 2,
	},
	{
		id: 2,
		name: 'Meetup Utrecht',
		slug: 'meetup-utrecht',
		kind: 'meetup',
		status: 'published',
		starts_at: '2099-03-14T13:00:00+01:00',
		ends_at: '2099-03-14T18:00:00+01:00',
		is_weekly: false,
		place: 'Utrecht Centraal',
		photo_path: null,
		short_description: 'Een middag anime-quiz en bordspellen.',
		description: null,
		signup_limit: 2,
		has_waitlist: true,
		contribution: 'aan de deur',
		contribution_cents: 300,
		age_note: null,
		bring_along: null,
		created_at: '2026-11-20T12:00:00Z',
		created_by: 2,
	},
] as const;

// The sign-ups, oldest first, as the signups table gives them. The story dashboard is member 1: signed up for the
// evening, and second on the waiting list of the full meetup.
export const SIGNUPS = [
	{
		event_id: 1,
		member_id: 1,
		status: 'signed_up',
		created_at: '2026-11-02T19:00:00Z',
		offer_expires_at: null,
	},
	{
		event_id: 2,
		member_id: 2,
		status: 'signed_up',
		created_at: '2026-11-21T10:00:00Z',
		offer_expires_at: null,
	},
	{
		event_id: 2,
		member_id: 3,
		status: 'signed_up',
		created_at: '2026-11-21T11:00:00Z',
		offer_expires_at: null,
	},
	{
		event_id: 2,
		member_id: 4,
		status: 'waitlist',
		created_at: '2026-11-22T09:00:00Z',
		offer_expires_at: null,
	},
	{
		event_id: 2,
		member_id: 1,
		status: 'waitlist',
		created_at: '2026-11-23T20:00:00Z',
		offer_expires_at: null,
	},
];

// A meetup still being planned, far ahead and without a photo, so it cannot be published yet.
const DRAFT_ROW: Tables<'events'> = {
	id: 4,
	name: 'Samen naar de bios',
	slug: 'samen-naar-de-bios',
	kind: 'meetup',
	status: 'concept',
	starts_at: '2099-04-18T19:30:00+02:00',
	ends_at: null,
	is_weekly: false,
	place: 'Leiden',
	photo_path: null,
	short_description: null,
	description: null,
	signup_limit: 10,
	has_waitlist: true,
	contribution: null,
	contribution_cents: null,
	age_note: null,
	bring_along: null,
	created_at: '2026-12-05T12:00:00Z',
	created_by: 1,
};

// The picnic of 1 January this year, which the viewer went to.
const PICNIC_ROW: Tables<'events'> = {
	id: 5,
	name: 'Picknick in het park',
	slug: 'picknick-in-het-park',
	kind: 'meetup',
	status: 'published',
	starts_at: `${THIS_YEAR}-01-01T12:00:00+01:00`,
	ends_at: `${THIS_YEAR}-01-01T16:00:00+01:00`,
	is_weekly: false,
	place: 'Amsterdam',
	photo_path: null,
	short_description: 'Een nieuwjaarspicknick.',
	description: null,
	signup_limit: null,
	has_waitlist: false,
	contribution: null,
	contribution_cents: null,
	age_note: null,
	bring_along: null,
	created_at: `${THIS_YEAR - 1}-12-01T12:00:00Z`,
	created_by: 2,
};

// The full meetup of the events list on today, from an hour ago until three hours from now: its event team scans
// members' cards there.
const MEETUP_TODAY_ROW: Tables<'events'> = {
	...EVENTS[1],
	starts_at: new Date(Date.now() - MILLISECONDS_PER_HOUR).toISOString(),
	ends_at: new Date(Date.now() + 3 * MILLISECONDS_PER_HOUR).toISOString(),
};

// Every event the pages of "Evenementen" load, as the events table gives them: the weekly evening and the meetup of the
// events list, the draft, the picnic, the con of today and the con before it. None has a photo, so no picture is asked
// from storage.
export const EVENT_ROWS: Tables<'events'>[] = [
	...EVENTS,
	DRAFT_ROW,
	PICNIC_ROW,
	CON_EVENT.event,
	PREVIOUS_CON,
];

// The sign-ups, oldest first, as the signups table gives them: those of the events list, and the viewer (member 1) and
// Second Member at the picnic.
export const SIGNUP_ROWS = [
	...SIGNUPS,
	{
		event_id: PICNIC_ROW.id,
		member_id: 1,
		status: 'signed_up',
		created_at: `${THIS_YEAR - 1}-12-20T10:00:00Z`,
		offer_expires_at: null,
	},
	{
		event_id: PICNIC_ROW.id,
		member_id: 2,
		status: 'signed_up',
		created_at: `${THIS_YEAR - 1}-12-21T10:00:00Z`,
		offer_expires_at: null,
	},
];

// The con of today as the pages of "Evenementen" show it: the con of Start, with someone without an account on its
// staff and Third Member's request to get out of the last block.
const EVENT_CON: LoadedConEdition = {
	...CON_TODAY,
	staff: [...CON_TODAY.staff, STAND_FRIEND],
	withdrawals: [ROSTER_REQUEST],
};

// What a con's pages ask for it, answered from the con as the pages show it: its settings (one object for the plan
// form's .single(), otherwise a list; with the name of its convention when the page asks for it), its days with their
// blocks, its staff (con_staff()), who said which day they cannot come, who stands in which block, the open requests,
// the packing list and the phase of the roster. The events list asks its staff, its settings and its blocks with how
// many stand in them, to count its staff and gaps. A row of the staff, the roster or the requests comes with the event
// its staff row belongs to (staff!inner (event_id)).
export const buildConAnswers = (edition: LoadedConEdition) => {
	const eventId = edition.loaded.event.id;
	const blocks = edition.days.flatMap((day) => day.blocks);
	const dayRows = edition.days.map((day) => ({
		id: day.id,
		event_id: eventId,
		day: day.day,
		opens_at: `${day.opensAt}:00`,
		closes_at: `${day.closesAt}:00`,
		blocks: day.blocks.map((block) => ({
			id: block.id,
			day_id: day.id,
			starts_at: block.startsAt.toISOString(),
			ends_at: block.endsAt.toISOString(),
		})),
	}));
	const staffRows = edition.staff.map((person) => ({
		staff_id: person.id,
		member_id: person.memberId ?? null,
		name: person.name,
		handle: person.handle ?? null,
		avatar_url: person.avatarUrl ?? null,
		rank: person.rank ?? null,
	}));
	const staffDayRows = [...edition.canCome].map(([key, canCome]) => {
		const [staffId, dayId] = key.split(':');

		return {
			staff_id: Number(staffId),
			day_id: Number(dayId),
			can_come: canCome,
			available_from: edition.dayParts.get(key)?.from ?? null,
			available_until: edition.dayParts.get(key)?.until ?? null,
			staff: { event_id: eventId },
		};
	});
	const lateRows = edition.lateArrivals.map((late) => ({
		staff_id: late.staffId,
		shift_starts_at: late.shiftStartsAt.toISOString(),
		arrives_at: late.arrivesAt.toISOString(),
		said_at: late.saidAt.toISOString(),
		staff: { event_id: eventId },
	}));
	const askRows = edition.shiftAsks.map((ask) => ({
		id: ask.id,
		block_id: ask.blockId,
		asked_by: ask.askedBy ?? null,
		asked_at: ask.askedAt.toISOString(),
		asked_count: ask.askedCount,
		filled_by: ask.filledBy ?? null,
		filled_at: ask.filledAt?.toISOString() ?? null,
		shift_ask_answers: ask.answers.map((answer) => ({
			staff_id: answer.staffId,
			can_help: answer.canHelp ?? null,
			read_at: answer.isRead ? ask.askedAt.toISOString() : null,
		})),
	}));
	const passedRows = [...edition.passedNotes].map(([staffId, note]) => ({
		staff_id: staffId,
		note: note || null,
		staff: { event_id: eventId },
	}));
	const entryRows = blocks.flatMap((block) => block.staffIds.map((staffId) => ({
		block_id: block.id,
		staff_id: staffId,
		// Everyone ticked their own blocks, but for those the event team put the viewer in.
		assigned_by: edition.ownPlannedBlockIds.has(block.id) && staffId === edition.ownStaffId ? 99 : edition.loaded.ownMemberId,
		created_at: edition.loaded.event.created_at,
		staff: { event_id: eventId },
	})));
	const withdrawalRows = [...edition.withdrawals, ...edition.ownAnswers].map((withdrawal) => ({
		...withdrawal,
		staff: { event_id: eventId },
	}));

	return [
		http.get('*/rest/v1/con_editions', ({ request }) => {
			const isOneObject = request.headers.get('accept')?.includes('vnd.pgrst.object') ?? false;
			const isConventionAsked = new URL(request.url).searchParams.get('select')?.includes('conventions') ?? false;
			const convention = edition.conventionName ? { name: edition.conventionName } : null;
			const row = isConventionAsked
				? {
					...edition.settings,
					conventions: convention,
				}
				: edition.settings;

			return HttpResponse.json(isOneObject ? row : [row]);
		}),
		http.get('*/rest/v1/con_edition_days', () => HttpResponse.json(dayRows)),
		http.post('*/rest/v1/rpc/con_staff', () => HttpResponse.json(staffRows)),
		http.get('*/rest/v1/staff_days', () => HttpResponse.json(staffDayRows)),
		http.get('*/rest/v1/staff_availability', () => HttpResponse.json(passedRows)),
		http.get('*/rest/v1/late_arrivals', () => HttpResponse.json(lateRows)),
		http.get('*/rest/v1/shift_asks', () => HttpResponse.json(askRows)),
		http.get('*/rest/v1/packing_nights', () => HttpResponse.json(edition.packingNights)),
		http.get('*/rest/v1/roster_entries', () => HttpResponse.json(entryRows)),
		http.get('*/rest/v1/roster_withdrawals', () => HttpResponse.json(withdrawalRows)),
		http.get('*/rest/v1/packing_list', () => HttpResponse.json(edition.packing)),
		// Another event's programme is left to the answers after these.
		http.get('*/rest/v1/programme_items', ({ request }) => (new URL(request.url).searchParams.get('event_id') === `eq.${eventId}` ? HttpResponse.json(edition.programme) : undefined)),
		http.post('*/rest/v1/rpc/roster_phase', () => HttpResponse.json(edition.phase)),
		http.get('*/rest/v1/staff', () => HttpResponse.json(staffRows.map(() => ({ event_id: eventId })))),
		http.get('*/rest/v1/blocks', () => HttpResponse.json(blocks.map((block) => ({
			starts_at: block.startsAt.toISOString(),
			con_edition_days: { event_id: eventId },
			roster_entries: [{ count: block.staffIds.length }],
		})))),
	];
};

// A new edition saved before its days were chosen.
const UNDATED_DRAFT = {
	id: 41,
	name: 'Dutch Comic Con Winter 2027',
	place: 'Jaarbeurs Utrecht',
	photo_path: null,
};

// What loadEvents asks, for every event or for one (id=eq.…): the events, the sign-ups, what the con of today needs to
// count its staff and gaps (and all a con's pages ask for it), and the visits of the con that is over (stand_visits).
// The events table also answers the con before another one (kind=eq.con, starts_at=lt.…), which "Kosten" and "Na
// afloop" ask with only its id and name, and the draft whose days are not chosen yet (starts_at=is.null).
export const EVENT_LIST_ANSWERS = [
	http.get('*/rest/v1/events', ({ request }) => {
		const params = new URL(request.url).searchParams;
		const id = params.get('id');

		if (params.get('starts_at') === 'is.null') {
			return HttpResponse.json([UNDATED_DRAFT]);
		}

		if (params.get('starts_at')?.startsWith('lt.')) {
			const previous = {
				id: PREVIOUS_CON.id,
				name: PREVIOUS_CON.name,
			};

			return HttpResponse.json(params.get('kind') === 'eq.con' ? [previous] : []);
		}

		return HttpResponse.json(id ? EVENT_ROWS.filter((row) => `eq.${row.id}` === id) : EVENT_ROWS);
	}),
	http.get('*/rest/v1/signups', ({ request }) => {
		const eventId = new URL(request.url).searchParams.get('event_id');

		return HttpResponse.json(eventId ? SIGNUP_ROWS.filter((row) => `eq.${row.event_id}` === eventId) : SIGNUP_ROWS);
	}),
	http.post('*/rest/v1/rpc/stand_visits', () => HttpResponse.json([
		{
			event_id: PREVIOUS_CON.id,
			visits: 349,
		},
	])),
	...buildConAnswers(EVENT_CON),
];

// Everyone on an event, as event_people() gives them: who made it, the hosts and who signed up. These are the con's
// staff with an account, and Fourth Member, who waits for the meetup.
const EVENT_PEOPLE = [
	...CON_TODAY.staff.map((person) => ({
		member_id: person.memberId,
		name: person.name,
		avatar_url: null,
		rank: person.rank,
	})),
	{
		member_id: 4,
		name: 'Fourth Member',
		avatar_url: null,
		rank: 'member',
	},
];

// What an event's page and its form ask besides: the programme (event_id=eq.…), everyone on the event, the exact
// address of the meetup (.maybeSingle(), so a list), and the member search of "Staff toevoegen" and of a host.
export const EVENT_ANSWERS = [
	...EVENT_LIST_ANSWERS,
	http.get('*/rest/v1/programme_items', ({ request }) => {
		const eventId = new URL(request.url).searchParams.get('event_id');

		return HttpResponse.json(PROGRAMME.filter((item) => `eq.${item.event_id}` === eventId));
	}),
	http.post('*/rest/v1/rpc/event_people', () => HttpResponse.json(EVENT_PEOPLE)),
	http.get('*/rest/v1/event_addresses', ({ request }) => {
		const isMeetup = new URL(request.url).searchParams.get('event_id') === 'eq.2';

		return HttpResponse.json(isMeetup ? [{ address: 'Voorbeeldstraat 12, Utrecht' }] : []);
	}),
	...HOST_SEARCH_ANSWERS,
];

const meta: Meta<typeof EventPage> = {
	title: 'Dashboard/Events/EventPage',
	component: EventPage,
	// The rows and answers are shared data, not stories: the other pages of "Evenementen" load the same events and con.
	excludeStories: [
		'EVENTS',
		'SIGNUPS',
		'EVENT_ROWS',
		'SIGNUP_ROWS',
		'buildConAnswers',
		'EVENT_LIST_ANSWERS',
		'EVENT_ANSWERS',
	],
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/evenementen/evenement/',
				query: { id: '3' },
			},
		},
		msw: [
			...EVENT_ANSWERS,
			...COST_ANSWERS,
			...AFTER_CON_ANSWERS,
		],
		docs: {
			description: {
				component: 'One event in the dashboard: a member reads it and signs up; the event team gets its own "Overzicht" and tabs to run it ("Programma", "Aanmeldingen", "Kosten"), and a con has "Staff", "Rooster" and "Na afloop" instead of "Aanmeldingen". One static page reads ?id= and &deel=, because events are made after the site is built.',
			},
			story: {
				inline: false,
				height: '56rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof EventPage>;

export const Default: Story = {};

export const Programme: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: {
					id: '3',
					deel: 'programma',
				},
			},
		},
	},
};

export const Staff: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: {
					id: '3',
					deel: 'staff',
				},
			},
		},
	},
};

export const Roster: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: {
					id: '3',
					deel: 'rooster',
				},
			},
		},
	},
};

export const Costs: Story = {
	parameters: {
		// Known: a heading level is skipped (heading-order).
		a11y: { test: 'todo' },
		nextjs: {
			navigation: {
				query: {
					id: '3',
					deel: 'kosten',
				},
			},
		},
	},
};

export const AfterCon: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: {
					id: '3',
					deel: 'na-afloop',
				},
			},
		},
	},
};

export const Survey: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: {
					id: '3',
					deel: 'enquete',
				},
			},
		},
		msw: [...CON_SURVEY_ANSWERS, ...EVENT_ANSWERS],
	},
};

export const Practical: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: {
					id: '3',
					deel: 'informatie',
				},
			},
		},
		msw: [
			...buildConAnswers({
				...EVENT_CON,
				settings: {
					...EVENT_CON.settings,
					convention_id: 1,
				},
				conventionName: 'Dutch Comic Con',
			}),
			...EDITION_PRACTICAL_ANSWERS,
			...EVENT_ANSWERS,
		],
	},
};

export const Meetup: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { id: '2' },
			},
		},
	},
};

export const MeetupToday: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { id: '2' },
			},
		},
		msw: [
			http.get('*/rest/v1/events', () => HttpResponse.json([MEETUP_TODAY_ROW])),
			...EVENT_ANSWERS,
			...COST_ANSWERS,
			...AFTER_CON_ANSWERS,
		],
	},
};

export const Signups: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: {
					id: '2',
					deel: 'aanmeldingen',
				},
			},
		},
	},
};

export const Draft: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { id: '4' },
			},
		},
	},
};

export const DraftProgramme: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: {
					id: '4',
					deel: 'programma',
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
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
