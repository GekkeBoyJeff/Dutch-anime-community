// Storybook stories for LeadersStart: the yakuza's Start in a week with a con, with "Komend", "Snel naar" as tiles and
// "Van jou" (Default); the yakuza's Start in a quiet week, with Amelia's nudge, what members want and "Snel naar" as rows
// (QuietWeek); the Oyabun's, with four numbers, "Komend", the new messages and the claims to pay (Oyabun); and the
// blocks when loading fails (Failed). Mock Service Worker answers the queries its blocks read: the numbers of "Leden",
// the claims of "Geld", the forms of "Berichten", the member's own claims, the parts of the programme they host, and the
// newest survey.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import type { NewForm } from '@/data/start/leadersStart';
import { APPROVED_CLAIM, OWN_OPEN_CLAIM } from '@/materials/dashboard/money/ClaimsPage/ClaimsPage.stories';
import { MONEY_PEOPLE } from '@/materials/dashboard/money/CostsPage/CostsPage.stories';
import { CON_EVENT } from '@/materials/dashboard/start/ConDay/ConDay.stories';
import {
	CHOICE_QUESTION,
	NUMBERS,
	OPEN_QUESTION,
	SURVEY,
} from '@/materials/dashboard/surveys/SurveyPage/SurveyPage.stories';

import LeadersStart from './LeadersStart';

// A form for "Help mee" nobody read yet, as Start shows it.
export const NEW_FORM: NewForm = {
	id: 71,
	name: 'Name Surname',
	message: 'Ik wil graag helpen op de stand bij de volgende con.',
	topic: 'help_mee',
	created_at: '2026-12-10T19:30:00Z',
};

// The same form as "Berichten › Formulieren" loads it, with every column it reads and no answers yet.
export const NEW_FORM_ROW = {
	...NEW_FORM,
	page: '/help-mee',
	email: 'naam@example.com',
	subject: 'Helpen bij de stand',
	fields: [],
	read_at: null,
	archived_at: null,
	answers: [],
};

// The claim to pay as "Geld › Declaraties" loads it, with the name of its event.
export const CLAIM_TO_PAY = {
	...APPROVED_CLAIM,
	events: { name: 'Meetup Utrecht' },
};

// The numbers of "Leden": members in the server, those who joined this month, and the tickets opened this week.
export const MEMBER_NUMBERS = {
	memberCount: 4512,
	newMembersThisMonth: 37,
	ticketsThisWeek: 9,
};

// A count is a HEAD request: the database says how many in content-range, which a browser shows a script only when
// access-control-expose-headers names it.
export const answerCount = (count: number) => new HttpResponse(null, {
	headers: {
		'content-range': `*/${count}`,
		'access-control-expose-headers': 'content-range',
	},
});

const meta: Meta<typeof LeadersStart> = {
	title: 'Dashboard/Start/LeadersStart',
	component: LeadersStart,
	// Shared data, not stories: StartPage's story answers with them too.
	excludeStories: ['NEW_FORM', 'NEW_FORM_ROW', 'CLAIM_TO_PAY', 'MEMBER_NUMBERS', 'answerCount'],
	parameters: {
		layout: 'padded',
		dashboard: true,
		msw: [
			// The members in the server, and those of them who joined this month (created_at=gte.…).
			http.head('*/rest/v1/members', ({ request }) => answerCount(new URL(request.url).searchParams.has('created_at') ? MEMBER_NUMBERS.newMembersThisMonth : MEMBER_NUMBERS.memberCount)),
			http.head('*/rest/v1/tickets', () => answerCount(MEMBER_NUMBERS.ticketsThisWeek)),
			// The member's own claims (member_id=eq.1), one of them open, and the claims Geld works with, of which one waits
			// to be paid.
			http.get('*/rest/v1/expense_claims', ({ request }) => HttpResponse.json(new URL(request.url).searchParams.has('member_id') ? [OWN_OPEN_CLAIM] : [CLAIM_TO_PAY])),
			http.post('*/rest/v1/rpc/money_people', () => HttpResponse.json(MONEY_PEOPLE)),
			// The events beside the member's own claims; the blocks themselves get the coming events from Start.
			http.get('*/rest/v1/events', () => HttpResponse.json([])),
			http.get('*/rest/v1/form_messages', () => HttpResponse.json([NEW_FORM_ROW])),
			http.get('*/rest/v1/programme_items', () => HttpResponse.json([])),
			// The newest sent survey, its first choice question and its first open question, and its numbers.
			http.get('*/rest/v1/surveys', () => HttpResponse.json([SURVEY])),
			http.get('*/rest/v1/survey_questions', () => HttpResponse.json([CHOICE_QUESTION, OPEN_QUESTION])),
			http.post('*/rest/v1/rpc/survey_results', () => HttpResponse.json(NUMBERS)),
		],
		docs: {
			description: {
				component: '"Start" for the yakuza and the Oyabun. The yakuza sees what is coming, their shift, quick ways into "Leden" and their own things; in a week without a con or a shift a nudge to organise something, with what members want. The Oyabun sees four numbers first, then the coming events, the new messages and the claims to pay.',
			},
			story: {
				inline: false,
				height: '48rem',
			},
		},
	},
	args: {
		access: {
			canOpenMembers: true,
			canOpenMoney: true,
			canOpenMessages: false,
			canOpenContent: true,
		},
		events: [CON_EVENT],
		now: new Date(),
		canEditEvents: true,
		isPhone: false,
	},
};

export default meta;

type Story = StoryObj<typeof LeadersStart>;

export const Default: Story = {};

export const QuietWeek: Story = {
	args: {
		events: [],
	},
};

export const Oyabun: Story = {
	args: {
		access: {
			canOpenMembers: true,
			canOpenMoney: true,
			canOpenMessages: true,
			canOpenContent: true,
		},
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
