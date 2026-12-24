import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { HttpResponse } from 'msw/http';

import { CON_EVENT, CON_TODAY, OWN_SHIFT } from '@/modules/events/eventsStoryData';
import { APPROVED_CLAIM, OWN_OPEN_CLAIM } from '@/modules/money/moneyStoryData';
import type { LeadersStartData } from '@/modules/start/data/leadersStart';
import { CHOICE_QUESTION, NUMBERS, OPEN_QUESTION, SURVEY } from '@/modules/surveys/surveysStoryData';

import LeadersStart from './LeadersStart';
import type { NewForm } from './LeadersStart';

// A form for "Help mee" nobody read yet, as Start shows it.
export const NEW_FORM: NewForm = {
	id: 71,
	name: 'Name Surname',
	message: 'Ik wil graag helpen op de stand bij de volgende con.',
	topic: 'help_mee',
	created_at: '2026-12-10T19:30:00Z',
};

// The same form as "Berichten › Formulieren" loads it, with every column it reads and no conversation yet.
export const NEW_FORM_ROW = {
	...NEW_FORM,
	page: '/help-mee',
	email: 'naam@example.com',
	discord_handle: null,
	subject: 'Helpen bij de stand',
	fields: [],
	read_at: null,
	archived_at: null,
	conversation: null,
};

// The claim to pay as "Geld › Declaraties" loads it, with the name of its event.
export const CLAIM_TO_PAY = {
	...APPROVED_CLAIM,
	events: { name: 'Meetup Utrecht' },
};

// The numbers of "Leden": members in the server, and those who joined this month.
export const MEMBER_NUMBERS = {
	memberCount: 4512,
	newMembersThisMonth: 37,
};

// What the blocks show: the numbers of "Leden", the claim of Second Member waiting to be paid, the new form, the
// member's own open claim, and the first choice question of the newest survey with its numbers.
const LEADERS_DATA: LeadersStartData = {
	...MEMBER_NUMBERS,
	claimsToPay: [
		{
			claim: APPROVED_CLAIM,
			person: {
				name: 'Second Member',
				handle: 'secondmember',
			},
			group: CLAIM_TO_PAY.events.name,
		},
	],
	newForms: [NEW_FORM],
	ownThings: [
		{
			kind: 'claim',
			claim: OWN_OPEN_CLAIM,
		},
	],
	wish: {
		surveyId: SURVEY.id,
		surveyTitle: SURVEY.title,
		responses: NUMBERS.responses,
		choices: CHOICE_QUESTION.items,
		counts: [233, 147, 104, 86, 42],
		answered: 612,
		openQuestionKey: OPEN_QUESTION.key,
	},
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
	// Shared data, not stories: StartPage's story answers with them.
	excludeStories: ['NEW_FORM', 'NEW_FORM_ROW', 'CLAIM_TO_PAY', 'MEMBER_NUMBERS', 'answerCount'],
	parameters: {
		dashboard: true,
		docs: {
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
		data: LEADERS_DATA,
		events: [CON_EVENT],
		upcoming: {
			edition: CON_TODAY,
			shift: OWN_SHIFT,
		},
		now: new Date(),
		canEditEvents: true,
		isQuietWeek: false,
		isPhone: false,
	},
};

export default meta;

type Story = StoryObj<typeof LeadersStart>;

export const Default: Story = {};

export const QuietWeek: Story = {
	args: {
		events: [],
		upcoming: undefined,
		isQuietWeek: true,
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
