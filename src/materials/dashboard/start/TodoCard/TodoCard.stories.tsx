// Storybook stories for TodoCard: "Te doen" before a con, with how many of the member's own things are packed and a
// declaration the treasurer paid out two days ago (Default), and the card when loading the declarations fails
// (Failed). Mock Service Worker answers the member's claims and the events beside them.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import type { ClaimRow } from '@/data/money/claims';
import { OWN_OPEN_CLAIM } from '@/materials/dashboard/money/ClaimsPage/ClaimsPage.stories';
import { CON_TODAY } from '@/materials/dashboard/start/ConDay/ConDay.stories';

import TodoCard from './TodoCard';

const DAY = 24 * 60 * 60 * 1000;

// The member's own claim, approved three days ago and paid out two days ago, so "Te doen" still lists it.
const PAID_CLAIM: ClaimRow = {
	...OWN_OPEN_CLAIM,
	status: 'paid',
	decided_at: new Date(Date.now() - 3 * DAY).toISOString(),
	decided_by: 2,
	paid_at: new Date(Date.now() - 2 * DAY).toISOString(),
	paid_by: 2,
};

const meta: Meta<typeof TodoCard> = {
	title: 'Dashboard/Start/TodoCard',
	component: TodoCard,
	parameters: {
		layout: 'padded',
		dashboard: true,
		msw: [
			http.get('*/rest/v1/expense_claims', () => HttpResponse.json([PAID_CLAIM])),
			// The events beside the member's claims, for the event each one was for.
			http.get('*/rest/v1/events', () => HttpResponse.json([])),
		],
		docs: {
			description: {
				component: '"Te doen" on "Start": before a con how many of the member\'s own things to bring are packed, and each declaration the treasurer paid out in the last two weeks. It stays away when there is neither.',
			},
			story: {
				inline: false,
				height: '16rem',
			},
		},
	},
	args: {
		convention: CON_TODAY,
	},
};

export default meta;

type Story = StoryObj<typeof TodoCard>;

export const Default: Story = {};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
