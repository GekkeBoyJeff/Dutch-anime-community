// Storybook stories for LeadersStart: the yakuza's Start in a week with a con, with "Komend", "Snel naar" as tiles and
// "Van jou" (Default); the yakuza's Start in a quiet week, with Amelia's nudge, what members want and "Snel naar" as rows
// (QuietWeek); and the Oyabun's, with four numbers, "Komend", the new messages and the claims to pay (Oyabun).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import type { LeadersStartData, NewForm } from '@/data/start/leadersStart';
import { APPROVED_CLAIM, OWN_OPEN_CLAIM } from '@/materials/dashboard/money/ClaimsPage/ClaimsPage.stories';
import { CON_EVENT } from '@/materials/dashboard/start/ConDay/ConDay.stories';
import {
	CHOICE_QUESTION,
	NUMBERS,
	OPEN_QUESTION,
	SURVEY,
} from '@/materials/dashboard/surveys/SurveyPage/SurveyPage.stories';

import LeadersStart from './LeadersStart';

// A form for "Help mee" nobody read yet, as the form_messages table gives it with the columns Start reads; StartPage's
// story answers with it too.
export const NEW_FORM: NewForm = {
	id: 71,
	name: 'Name Surname',
	message: 'Ik wil graag helpen op de stand bij de volgende con.',
	topic: 'help_mee',
	created_at: '2026-12-10T19:30:00Z',
};

// The numbers of "Leden": members in the server, those who joined this month, and the tickets opened this week.
export const MEMBER_NUMBERS = {
	memberCount: 4512,
	newMembersThisMonth: 37,
	ticketsThisWeek: 9,
};

// The numbers of the survey's first choice question, for what members want.
const WISH_NUMBERS = NUMBERS.questions.find((question) => question.id === CHOICE_QUESTION.id);

// What loadLeadersStart() gives a leader with access to every module: the numbers of "Leden", a claim to pay, a new
// form for "Help mee", one of their own claims and what members want, from the newest survey.
const LEADERS_DATA: LeadersStartData = {
	...MEMBER_NUMBERS,
	claimsToPay: [
		{
			claim: APPROVED_CLAIM,
			person: {
				name: 'Second Member',
				handle: 'secondmember',
			},
			group: 'Meetup Utrecht',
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
		counts: WISH_NUMBERS?.counts ?? [],
		answered: WISH_NUMBERS?.answered ?? 0,
		openQuestionId: OPEN_QUESTION.id,
	},
};

const meta: Meta<typeof LeadersStart> = {
	title: 'Dashboard/Start/LeadersStart',
	component: LeadersStart,
	// NEW_FORM and MEMBER_NUMBERS are shared data, not stories: StartPage's story answers with them too.
	excludeStories: ['NEW_FORM', 'MEMBER_NUMBERS'],
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: '"Start" for the yakuza and the Oyabun. The yakuza sees what is coming, their shift, quick ways into "Leden" and their own things; in a week without a con or a shift a nudge to organise something, with what members want. The Oyabun sees four numbers first, then the coming events, the new messages and the claims to pay.',
			},
		},
	},
	args: {
		data: LEADERS_DATA,
		events: [CON_EVENT],
		now: new Date(),
		canEditEvents: true,
		canOpenMessages: false,
		onSearchMember: fn(),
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
		canOpenMessages: true,
	},
};
