// Storybook stories for StartPage: "Start" as the Oyabun of the story dashboard sees it, with the four numbers, the
// coming events, the new messages and the claims to pay (Default), and the page when loading fails (Failed). Mock
// Service Worker answers the own card, the events, the new roles and what the leaders' blocks load. The yakuza's version
// is in LeadersStart's stories and the con day in ConDay's; a member's and the event team's (MemberStart and
// EventTeamStart in StartPage.tsx) show only for someone without access to "Leden", which the story dashboard is not.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { EVENTS, SIGNUPS } from '@/materials/dashboard/me/OwnEvents/OwnEvents.stories';
import { OWN_MEMBER } from '@/materials/dashboard/me/OwnOverviewPage/OwnOverviewPage.stories';
import { APPROVED_CLAIM } from '@/materials/dashboard/money/ClaimsPage/ClaimsPage.stories';
import { MONEY_PEOPLE } from '@/materials/dashboard/money/CostsPage/CostsPage.stories';
import { MEMBER_NUMBERS, NEW_FORM } from '@/materials/dashboard/start/LeadersStart/LeadersStart.stories';

import StartPage from './StartPage';

// A count is a HEAD request: the database says how many in content-range, which a browser shows a script only when
// access-control-expose-headers names it.
const answerCount = (count: number) => new HttpResponse(null, {
	headers: {
		'content-range': `*/${count}`,
		'access-control-expose-headers': 'content-range',
	},
});

const meta: Meta<typeof StartPage> = {
	title: 'Dashboard/Start/StartPage',
	component: StartPage,
	parameters: {
		layout: 'padded',
		dashboard: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/',
			},
		},
		msw: [
			http.get('*/rest/v1/members', () => HttpResponse.json(OWN_MEMBER)),
			// The members in the server, and those of them who joined this month (created_at=gte.…).
			http.head('*/rest/v1/members', ({ request }) => answerCount(new URL(request.url).searchParams.has('created_at') ? MEMBER_NUMBERS.newMembersThisMonth : MEMBER_NUMBERS.memberCount)),
			http.head('*/rest/v1/tickets', () => answerCount(MEMBER_NUMBERS.ticketsThisWeek)),
			http.head('*/rest/v1/scans', () => answerCount(3)),
			http.post('*/rest/v1/rpc/my_card_token', () => HttpResponse.json('story-card-token')),
			http.post('*/rest/v1/rpc/my_warns', () => HttpResponse.json([])),
			http.post('*/rest/v1/rpc/my_ban', () => HttpResponse.json([])),
			http.post('*/rest/v1/rpc/my_supporter_tier', () => HttpResponse.json(null)),
			http.post('*/rest/v1/rpc/my_role_access', () => HttpResponse.json([])),
			http.get('*/rest/v1/events', () => HttpResponse.json(EVENTS)),
			http.get('*/rest/v1/signups', () => HttpResponse.json(SIGNUPS)),
			// The claims to pay (status=eq.approved), and the member's own claims (member_id=eq.1), which are none.
			http.get('*/rest/v1/expense_claims', ({ request }) => HttpResponse.json(new URL(request.url).searchParams.has('member_id') ? [] : [APPROVED_CLAIM])),
			http.post('*/rest/v1/rpc/money_people', () => HttpResponse.json(MONEY_PEOPLE)),
			http.get('*/rest/v1/form_messages', () => HttpResponse.json([NEW_FORM])),
			http.get('*/rest/v1/programme_items', () => HttpResponse.json([])),
			http.get('*/rest/v1/surveys', () => HttpResponse.json([])),
			http.get('*/rest/v1/survey_questions', () => HttpResponse.json([])),
		],
		docs: {
			description: {
				component: '"Start": "what do I need to do now?". Everyone gets their own version, built from blocks that follow their access: a member\'s, an event planner\'s, the yakuza\'s and the Oyabun\'s, and on a con day the shift of someone on the con\'s staff. The story dashboard is an Oyabun with access to every module.',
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

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
