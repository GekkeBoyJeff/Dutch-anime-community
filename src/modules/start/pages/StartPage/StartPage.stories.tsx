// Storybook stories for StartPage: "Start" as the Oyabun of the story dashboard sees it, greeted on the page colour with
// what is planned under the greeting, the event team's numbers on the cards, and in the white panel the four numbers,
// the claims to pay and the new messages (Default); a member's Start, with their own events first and their status,
// supporter tier and badges in the panel (Member), with steps of their card still to do (MemberCardNotFinished), with
// nothing signed up (MemberNothingSignedUp), with nothing planned
// (MemberNothingPlanned) and with a shift at a con in two days, which the panel then holds with "Te doen"
// (MemberWithShift); the Oyabun on the staff of the con of today, greeted with luck and the con's numbers under the
// greeting (OnConDay); and the page when loading fails (Failed). Mock Service Worker answers the queries Start reads: the
// events, the own card and badges, the new roles, the member's claims, and the queries of "Leden", "Geld", "Berichten",
// "Jij", "Evenementen" and "Inhoud" the leaders' parts read. The yakuza's panel is in LeadersStart's stories and the
// con day in ConDay's.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { MILLISECONDS_PER_DAY } from '@/lib/durations';
import { getDutchDay } from '@/lib/formatDates';
import type { LoadedConEdition } from '@/modules/events/data/conEdition';
import { buildConAnswers, EVENTS, SIGNUPS } from '@/modules/events/pages/EventPage/EventPage.stories';
import { BADGES, NEXT_CON } from '@/modules/me/components/BadgeStamps/BadgeStamps.stories';
import { countScans, OWN_MEMBER } from '@/modules/me/pages/OwnOverviewPage/OwnOverviewPage.stories';
import { MONEY_PEOPLE } from '@/modules/money/pages/CostsPage/CostsPage.stories';
import { CON_EVENT, CON_TODAY, TODAY_DAY } from '@/modules/start/components/ConDay/ConDay.stories';
import {
	answerCount,
	CLAIM_TO_PAY,
	MEMBER_NUMBERS,
	NEW_FORM_ROW,
} from '@/modules/start/components/LeadersStart/LeadersStart.stories';

import StartPage from './StartPage';

// A moment some days from today at a time of day, so the cards count their days from the moment the story opens.
const inDays = (days: number, hours: number, minutes = 0): string => {
	const moment = new Date();

	moment.setDate(moment.getDate() + days);
	moment.setHours(hours, minutes, 0, 0);

	return moment.toISOString();
};

// The coming events of a member's Start, as the events table gives them (every column, from the meetup of the events
// list): two meetups, one of them full, a watchparty and a weekly evening online without a limit, and a con the member
// is not on the staff of. None has a photo, so no picture is asked from storage.
const MEMBER_EVENTS = [
	{
		...EVENTS[1],
		id: 21,
		name: 'Spelletjesmiddag',
		slug: 'spelletjesmiddag',
		starts_at: inDays(10, 13),
		ends_at: inDays(10, 18),
		place: 'Den Haag',
		signup_limit: 20,
	},
	{
		...EVENTS[1],
		id: 22,
		name: 'Samen naar de bios',
		slug: 'samen-naar-de-bios',
		starts_at: inDays(17, 14, 30),
		ends_at: null,
		place: 'Pathé Leiden',
		signup_limit: 2,
	},
	{
		...EVENTS[1],
		id: 23,
		name: 'Watchparty: Frieren',
		slug: 'watchparty-frieren',
		kind: 'online',
		starts_at: inDays(2, 20),
		ends_at: null,
		place: 'Discord #bioscoop',
		signup_limit: null,
		has_waitlist: false,
	},
	{
		...EVENTS[1],
		id: 24,
		name: 'Dutch Comic Con winter',
		slug: 'dutch-comic-con-winter',
		kind: 'con',
		starts_at: inDays(2, 10),
		ends_at: inDays(3, 17),
		place: 'Jaarbeurs Utrecht',
		signup_limit: null,
		has_waitlist: false,
	},
	{
		...EVENTS[1],
		id: 25,
		name: 'Anime-avond',
		slug: 'anime-avond',
		kind: 'online',
		starts_at: inDays(-8, 20),
		ends_at: null,
		is_weekly: true,
		place: 'Discord #bioscoop',
		signup_limit: null,
		has_waitlist: false,
	},
];

// One sign-up as the signups table gives it.
const buildSignup = (eventId: number, memberId: number, status: 'signed_up' | 'waitlist') => ({
	event_id: eventId,
	member_id: memberId,
	status,
	created_at: '2026-11-02T19:00:00Z',
	offer_expires_at: null,
});

// Who signed up besides the viewer (member 1): three at the first meetup; two with a spot and two waiting at the full
// one; five at the watchparty and two at the weekly evening.
const OTHER_SIGNUPS = [
	buildSignup(21, 2, 'signed_up'),
	buildSignup(21, 3, 'signed_up'),
	buildSignup(21, 4, 'signed_up'),
	buildSignup(22, 2, 'signed_up'),
	buildSignup(22, 3, 'signed_up'),
	buildSignup(22, 4, 'waitlist'),
	buildSignup(22, 5, 'waitlist'),
	buildSignup(23, 2, 'signed_up'),
	buildSignup(23, 3, 'signed_up'),
	buildSignup(23, 4, 'signed_up'),
	buildSignup(23, 5, 'signed_up'),
	buildSignup(23, 6, 'signed_up'),
	buildSignup(25, 2, 'signed_up'),
	buildSignup(25, 3, 'signed_up'),
];

// The viewer with a spot at the first meetup and third on the waiting list of the full one.
const MEMBER_SIGNUPS = [
	...OTHER_SIGNUPS,
	buildSignup(21, 1, 'signed_up'),
	buildSignup(22, 1, 'waitlist'),
];

// The con of today moved two days on, as loadConEdition() gives it: the viewer (staff 11) stands in its middle block.
const COMING_CON: LoadedConEdition = {
	...CON_TODAY,
	days: [
		{
			...TODAY_DAY,
			day: getDutchDay(new Date(Date.now() + 2 * MILLISECONDS_PER_DAY)),
			date: new Date(Date.now() + 2 * MILLISECONDS_PER_DAY),
			blocks: TODAY_DAY.blocks.map((block) => ({
				...block,
				startsAt: new Date(block.startsAt.getTime() + 2 * MILLISECONDS_PER_DAY),
				endsAt: new Date(block.endsAt.getTime() + 2 * MILLISECONDS_PER_DAY),
				hasStarted: false,
				isOver: false,
			})),
		},
	],
	phase: 'fixed',
};

// That con as the events table gives it, in two days.
const COMING_CON_ROW = {
	...CON_EVENT.event,
	starts_at: COMING_CON.days[0]?.blocks[0]?.startsAt.toISOString() ?? '',
	ends_at: COMING_CON.days[0]?.blocks.at(-1)?.endsAt.toISOString() ?? '',
};

// What loadEvents asks for these events, for all of them or for one (id=eq.…), and for a con among them its staff, its
// settings and its blocks, none of which the member may see. A story with a con of the member's own lists that con's
// answers before these.
const answerEvents = (rows: { id: number }[], signups: { event_id: number }[]) => [
	http.get('*/rest/v1/events', ({ request }) => {
		const id = new URL(request.url).searchParams.get('id');

		return HttpResponse.json(id ? rows.filter((row) => `eq.${row.id}` === id) : rows);
	}),
	http.get('*/rest/v1/signups', ({ request }) => {
		const eventId = new URL(request.url).searchParams.get('event_id');

		return HttpResponse.json(eventId ? signups.filter((row) => `eq.${row.event_id}` === eventId) : signups);
	}),
	http.get('*/rest/v1/staff', () => HttpResponse.json([])),
	http.get('*/rest/v1/con_editions', () => HttpResponse.json([])),
	http.get('*/rest/v1/blocks', () => HttpResponse.json([])),
];

// What a member's Start asks besides the events: their card (a Kaikei supporter since March 2025, as my_support()
// gives it with .single(): one object), their badges and the next con, their new roles (none) and their own claims
// (none).
const MEMBER_ANSWERS = [
	http.get('*/rest/v1/members', () => HttpResponse.json(OWN_MEMBER)),
	http.post('*/rest/v1/rpc/my_card_token', () => HttpResponse.json('story-card-token')),
	http.post('*/rest/v1/rpc/my_warns', () => HttpResponse.json([])),
	http.post('*/rest/v1/rpc/my_ban', () => HttpResponse.json([])),
	http.post('*/rest/v1/rpc/my_support', () => HttpResponse.json({
		tier: 'kaikei',
		since: '2025-03-02',
		total_cents: 900,
		may_be_on_thank_you_wall: true,
	})),
	http.head('*/rest/v1/scans', countScans),
	http.post('*/rest/v1/rpc/my_badges', () => HttpResponse.json(BADGES)),
	http.post('*/rest/v1/rpc/my_next_con', () => HttpResponse.json(NEXT_CON)),
	http.post('*/rest/v1/rpc/my_role_access', () => HttpResponse.json([])),
	http.get('*/rest/v1/expense_claims', () => HttpResponse.json([])),
];

const meta: Meta<typeof StartPage> = {
	title: 'Dashboard/Start/StartPage',
	component: StartPage,
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/',
			},
		},
		msw: [
			http.get('*/rest/v1/members', () => HttpResponse.json(OWN_MEMBER)),
			// The members in the server, and those of them who joined this month (created_at=gte.…).
			http.head('*/rest/v1/members', ({ request }) => answerCount(new URL(request.url).searchParams.has('created_at') ? MEMBER_NUMBERS.newMembersThisMonth : MEMBER_NUMBERS.memberCount)),
			http.head('*/rest/v1/scans', () => answerCount(3)),
			http.post('*/rest/v1/rpc/my_card_token', () => HttpResponse.json('story-card-token')),
			http.post('*/rest/v1/rpc/my_warns', () => HttpResponse.json([])),
			http.post('*/rest/v1/rpc/my_ban', () => HttpResponse.json([])),
			http.post('*/rest/v1/rpc/my_support', () => HttpResponse.json({
				tier: null,
				since: null,
				total_cents: 0,
				may_be_on_thank_you_wall: false,
			})),
			http.post('*/rest/v1/rpc/my_badges', () => HttpResponse.json(BADGES)),
			http.post('*/rest/v1/rpc/my_next_con', () => HttpResponse.json(NEXT_CON)),
			http.post('*/rest/v1/rpc/my_role_access', () => HttpResponse.json([])),
			http.get('*/rest/v1/events', () => HttpResponse.json(EVENTS)),
			http.get('*/rest/v1/signups', () => HttpResponse.json(SIGNUPS)),
			// The claims Geld works with (status=in.(open,approved,paid)), of which one waits to be paid, and the member's own
			// claims (member_id=eq.1), which are none.
			http.get('*/rest/v1/expense_claims', ({ request }) => HttpResponse.json(new URL(request.url).searchParams.has('member_id') ? [] : [CLAIM_TO_PAY])),
			http.post('*/rest/v1/rpc/money_people', () => HttpResponse.json(MONEY_PEOPLE)),
			http.get('*/rest/v1/form_messages', () => HttpResponse.json([NEW_FORM_ROW])),
			// No member has a site account with the address of the new form, and no page of the site holds a form.
			http.post('*/rest/v1/rpc/find_message_senders', () => HttpResponse.json([])),
			http.get('*/rest/v1/pages', () => HttpResponse.json([])),
			http.get('*/rest/v1/programme_items', () => HttpResponse.json([])),
			http.get('*/rest/v1/surveys', () => HttpResponse.json([])),
		],
		docs: {
			description: {
				component: '"Start": "what do I need to do now?". Everyone is greeted on the page colour with what is planned under the greeting; the white panel holds what belongs to their role: a member\'s status, the next shift of someone on a con\'s staff, the yakuza\'s and the Oyabun\'s parts, and on a con day the shift. The story dashboard is an Oyabun with access to every module; the member\'s stories use a member\'s dashboard.',
			},
			story: {
				inline: false,
				height: '52rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof StartPage>;

export const Default: Story = {};

export const Member: Story = {
	parameters: {
		dashboard: 'member',
		msw: [
			...MEMBER_ANSWERS,
			...answerEvents(MEMBER_EVENTS, MEMBER_SIGNUPS),
		],
	},
};

// The steps of their card that are still to do stand above the planning, for whoever pressed "Later".
export const MemberCardNotFinished: Story = {
	parameters: {
		dashboard: 'member',
		msw: [
			http.get('*/rest/v1/members', () => HttpResponse.json({
				...OWN_MEMBER,
				answered_card_steps: ['name', 'photo'],
			})),
			...MEMBER_ANSWERS,
			...answerEvents(MEMBER_EVENTS, MEMBER_SIGNUPS),
		],
	},
};

export const MemberNothingSignedUp: Story = {
	parameters: {
		dashboard: 'member',
		msw: [
			...MEMBER_ANSWERS,
			...answerEvents(MEMBER_EVENTS, OTHER_SIGNUPS),
		],
	},
};

export const MemberNothingPlanned: Story = {
	parameters: {
		dashboard: 'member',
		msw: [
			...MEMBER_ANSWERS,
			...answerEvents([], []),
		],
	},
};

export const MemberWithShift: Story = {
	parameters: {
		dashboard: 'member',
		msw: [
			...MEMBER_ANSWERS,
			// The viewer is on the staff of the con in two days: listed before buildConAnswers, whose staff rows leave out
			// who, and before answerEvents, which shows a con without its staff.
			http.get('*/rest/v1/staff', () => HttpResponse.json([
				{
					event_id: COMING_CON_ROW.id,
					member_id: 1,
				},
			])),
			...buildConAnswers(COMING_CON),
			...answerEvents([...MEMBER_EVENTS, COMING_CON_ROW], MEMBER_SIGNUPS),
		],
	},
};

export const OnConDay: Story = {
	parameters: {
		msw: [
			...MEMBER_ANSWERS,
			// The Oyabun is on the staff of the con of today: listed before buildConAnswers, whose staff rows leave out who.
			http.get('*/rest/v1/staff', () => HttpResponse.json([
				{
					event_id: CON_EVENT.event.id,
					member_id: 1,
				},
			])),
			...buildConAnswers(CON_TODAY),
			...answerEvents([CON_EVENT.event], []),
			// What stands under the shift for who leads: the members, and no new form, survey or part to host.
			http.head('*/rest/v1/members', () => answerCount(MEMBER_NUMBERS.memberCount)),
			http.get('*/rest/v1/form_messages', () => HttpResponse.json([])),
			http.post('*/rest/v1/rpc/find_message_senders', () => HttpResponse.json([])),
			http.get('*/rest/v1/pages', () => HttpResponse.json([])),
			http.get('*/rest/v1/programme_items', () => HttpResponse.json([])),
			http.get('*/rest/v1/surveys', () => HttpResponse.json([])),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
