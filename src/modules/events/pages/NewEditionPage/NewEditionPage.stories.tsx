// Storybook stories for NewEditionPage: "Nieuwe editie" from Evenementen, on the first step with the conventions to
// choose from (Default); from a convention (?conventie=), on "Naam en foto" with its picture (FromConvention), on
// "Dagen" before a day is picked (DaysEmpty) and on "Controleren", which says what is missing (CheckMissing); and a
// draft to go on with (?id=) on each later step as its address names it (?stap=), filled in. "Naam en foto" of a con
// without a convention asks its place and a photo (WithoutConvention). A published con is changed in the same steps, from
// every part at once (Published) and in one of them (PublishedDays); another con to take over (Copy); and one that is
// gone says so (Gone). A step's links do not move a story, so each step has its own. Mock Service Worker answers the
// conventions, the newest edition and the draft: its event, settings, days, programme and staff. Never press
// "Publiceren", "Opslaan" or "Opslaan als concept": they save.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { MILLISECONDS_PER_DAY } from '@/lib/durations';
import { CONS_PEOPLE, CONVENTIONS } from '@/modules/cons/pages/ConsPage/ConsPage.stories';
import { getNextDay } from '@/modules/events/lib/calculateConDay';
import { EVENT_ANSWERS } from '@/modules/events/pages/EventPage/EventPage.stories';
import { CON_EVENT, CON_TODAY } from '@/modules/start/components/ConDay/ConDay.stories';

import NewEditionPage from './NewEditionPage';

const DRAFT_ID = 40;

// The Saturday two months ahead and the Sunday after it: the days of the draft, which have to lie ahead.
const findSaturday = (): string => {
	const day = new Date(Date.now() + 60 * MILLISECONDS_PER_DAY);
	day.setUTCDate(day.getUTCDate() + (6 - day.getUTCDay()));

	return day.toISOString().slice(0, 10);
};
const SATURDAY = findSaturday();
const SUNDAY = getNextDay(SATURDAY);

// Answers a table for one event only; every other event is left to the answers after these.
const answerEvent = (eventId: number, table: string, filter: string, rows: unknown) => http.get(`*/rest/v1/${table}`, ({ request }) => {
	if (new URL(request.url).searchParams.get(filter) !== `eq.${eventId}`) {
		return undefined;
	}

	return HttpResponse.json(rows as never);
});

// The draft as it is saved: two days, the first into the night, a programme, and three on its staff.
const DRAFT_ANSWERS = [
	answerEvent(DRAFT_ID, 'events', 'id', [
		{
			...CON_EVENT.event,
			id: DRAFT_ID,
			slug: 'animecon-winter',
			name: 'Animecon Winter 2027',
			status: 'concept',
			photo_path: null,
			starts_at: `${SATURDAY}T09:00:00Z`,
			ends_at: `${SUNDAY}T16:00:00Z`,
		},
	]),
	answerEvent(DRAFT_ID, 'con_editions', 'event_id', {
		...CON_TODAY.settings,
		event_id: DRAFT_ID,
		convention_id: 1,
	}),
	answerEvent(DRAFT_ID, 'con_edition_days', 'event_id', [
		{
			id: 401,
			event_id: DRAFT_ID,
			day: SATURDAY,
			opens_at: '10:00:00',
			closes_at: '01:00:00',
		},
		{
			id: 402,
			event_id: DRAFT_ID,
			day: SUNDAY,
			opens_at: '10:00:00',
			closes_at: '17:00:00',
		},
	]),
	answerEvent(DRAFT_ID, 'programme_items', 'event_id', [
		{
			id: 411,
			event_id: DRAFT_ID,
			day: SATURDAY,
			starts_at: '09:00:00',
			duration_minutes: 60,
			title: 'Opbouw',
			note: 'Stand B12',
			is_staff_only: true,
			host_member_id: null,
		},
		{
			id: 412,
			event_id: DRAFT_ID,
			day: SATURDAY,
			starts_at: '13:00:00',
			duration_minutes: 30,
			title: 'Meet & greet',
			note: 'Zaal 2',
			is_staff_only: false,
			host_member_id: null,
		},
		{
			id: 413,
			event_id: DRAFT_ID,
			day: SUNDAY,
			starts_at: '15:00:00',
			duration_minutes: 45,
			title: 'Quiz',
			note: 'Zaal 3',
			is_staff_only: false,
			host_member_id: null,
		},
	]),
	http.post('*/rest/v1/rpc/con_staff', async ({ request }) => {
		const { target_event: eventId } = await request.clone().json() as { target_event: number };

		if (eventId !== DRAFT_ID) {
			return undefined;
		}

		return HttpResponse.json([
			...CON_TODAY.staff.slice(0, 2).map((person) => ({
				staff_id: person.id,
				member_id: person.memberId ?? null,
				name: person.name,
				handle: person.handle ?? null,
				avatar_url: null,
				rank: person.rank ?? null,
			})),
			{
				staff_id: 49,
				member_id: null,
				name: 'Friend Surname',
				handle: null,
				avatar_url: null,
				rank: null,
			},
		]);
	}),
];

// The published con of today as an edition of the convention, with when setting up starts.
const PUBLISHED_ANSWER = answerEvent(CON_EVENT.event.id, 'con_editions', 'event_id', {
	...CON_TODAY.settings,
	convention_id: 1,
	setup_at: CON_EVENT.event.starts_at,
});

// How many signed up for a con: the steps only count them, so the number is in the header.
const SIGNUP_COUNT_ANSWER = http.head('*/rest/v1/signups', () => new HttpResponse(null, { headers: { 'content-range': '*/5' } }));

// The convention of the con the event answers hold, with its editions.
const CONVENTION = {
	name: 'Animecon',
	place: 'Den Haag',
	short_name: 'AC',
	colour: 'plum',
	logo_path: null,
	con_editions: [
		{
			events: {
				id: CON_EVENT.event.id,
				name: CON_EVENT.event.name,
				status: 'published',
				starts_at: CON_EVENT.event.starts_at,
			},
		},
	],
};

// The conventions as the first step's list asks them, and one of them (id=eq.…) as "Nieuwe editie" asks it: a list for
// the steps, one object for the picture it draws on publishing (.single()).
const CONVENTION_ANSWER = http.get('*/rest/v1/conventions', ({ request }) => {
	if (!new URL(request.url).searchParams.has('id')) {
		return HttpResponse.json(CONVENTIONS);
	}

	const isOneObject = request.headers.get('accept')?.includes('vnd.pgrst.object') ?? false;

	return HttpResponse.json(isOneObject ? CONVENTION : [CONVENTION]);
});

// What the newest edition's staff brought, each with who brought it.
const PACKING_ANSWER = http.get('*/rest/v1/packing_list', () => HttpResponse.json(CON_TODAY.staff.map((person) => ({
	name: `Iets van ${person.name}`,
	staff: {
		member_id: person.memberId ?? null,
		name: null,
	},
}))));

const meta: Meta<typeof NewEditionPage> = {
	title: 'Dashboard/Events/NewEditionPage',
	component: NewEditionPage,
	parameters: {
		dashboard: true,
		dashboardFrame: true,
		msw: [
			...DRAFT_ANSWERS,
			PUBLISHED_ANSWER,
			SIGNUP_COUNT_ANSWER,
			CONVENTION_ANSWER,
			PACKING_ANSWER,
			http.post('*/rest/v1/rpc/cons_people', () => HttpResponse.json(CONS_PEOPLE)),
			...EVENT_ANSWERS,
		],
		docs: {
			description: {
				component: '"Nieuwe editie": an edition of a con in seven steps. Which con, its name and picture, its days, its programme, the roster, who helps, and a check before it is published. It can be saved as a draft at every step, also while something is missing, and gone on with later. A published con is changed in the same steps.',
			},
			story: {
				inline: false,
				height: '56rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof NewEditionPage>;

export const Default: Story = {};

export const FromConvention: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { conventie: '1' },
			},
		},
	},
};

export const WithoutConvention: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { stap: 'naam' },
			},
		},
	},
};

export const DaysEmpty: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: {
					conventie: '1',
					stap: 'dagen',
				},
			},
		},
	},
};

export const Days: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: {
					id: String(DRAFT_ID),
					stap: 'dagen',
				},
			},
		},
	},
};

export const Programme: Story = {
	parameters: {
		// Known: a heading level is skipped (heading-order).
		a11y: { test: 'todo' },
		nextjs: {
			navigation: {
				query: {
					id: String(DRAFT_ID),
					stap: 'programma',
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
					id: String(DRAFT_ID),
					stap: 'rooster',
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
					id: String(DRAFT_ID),
					stap: 'staff',
				},
			},
		},
	},
};

export const Check: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: {
					id: String(DRAFT_ID),
					stap: 'controleren',
				},
			},
		},
	},
};

export const CheckMissing: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: {
					conventie: '1',
					stap: 'controleren',
				},
			},
		},
	},
};

export const Published: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: {
					id: String(CON_EVENT.event.id),
					stap: 'controleren',
				},
			},
		},
	},
};

export const PublishedDays: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: {
					id: String(CON_EVENT.event.id),
					stap: 'dagen',
				},
			},
		},
	},
};

export const Copy: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { kopie: String(CON_EVENT.event.id) },
			},
		},
	},
};

export const Gone: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { id: '99' },
			},
		},
	},
};
