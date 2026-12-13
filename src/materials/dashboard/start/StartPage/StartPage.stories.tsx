// Storybook stories for StartPage: "Start" as the Oyabun of the story dashboard sees it, with the four numbers, the
// coming events, the new messages and the claims to pay (Default), and the page when loading fails (Failed). Mock
// Service Worker answers the queries Start reads: the events (none of them a con), the own card, the new roles, the
// member's claims, and the queries of "Leden", "Geld", "Berichten", "Jij", "Evenementen" and "Inhoud" the leaders' blocks
// read. The yakuza's version is in LeadersStart's stories and the con day in ConDay's; a member's and the event team's
// (MemberStart and EventTeamStart in StartPage.tsx) show only for someone without access to "Leden", which the story
// dashboard is not.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { EVENTS, SIGNUPS } from '@/materials/dashboard/events/EventPage/EventPage.stories';
import { OWN_MEMBER } from '@/materials/dashboard/me/OwnOverviewPage/OwnOverviewPage.stories';
import { MONEY_PEOPLE } from '@/materials/dashboard/money/CostsPage/CostsPage.stories';
import {
	answerCount,
	CLAIM_TO_PAY,
	MEMBER_NUMBERS,
	NEW_FORM_ROW,
} from '@/materials/dashboard/start/LeadersStart/LeadersStart.stories';

import StartPage from './StartPage';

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
			http.post('*/rest/v1/rpc/my_support', () => HttpResponse.json({
				tier: null,
				since: null,
				total_cents: 0,
				may_be_on_thank_you_wall: false,
			})),
			http.post('*/rest/v1/rpc/my_role_access', () => HttpResponse.json([])),
			http.get('*/rest/v1/events', () => HttpResponse.json(EVENTS)),
			http.get('*/rest/v1/signups', () => HttpResponse.json(SIGNUPS)),
			// The claims Geld works with (status=in.(open,approved,paid)), of which one waits to be paid, and the member's own
			// claims (member_id=eq.1), which are none.
			http.get('*/rest/v1/expense_claims', ({ request }) => HttpResponse.json(new URL(request.url).searchParams.has('member_id') ? [] : [CLAIM_TO_PAY])),
			http.post('*/rest/v1/rpc/money_people', () => HttpResponse.json(MONEY_PEOPLE)),
			http.get('*/rest/v1/form_messages', () => HttpResponse.json([NEW_FORM_ROW])),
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
