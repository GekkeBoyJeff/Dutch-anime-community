// Storybook stories for OwnSignupsPage: "Mijn aanmeldingen" with the weekly online evening the viewer signed up for and
// the meetup where they wait second, then the picnic they went to under "Geweest" (Default), a member who signed up for
// nothing (Empty), and the page when loading fails (Failed). Mock Service Worker answers the events and the sign-ups,
// and for the cons their staff, roster and visits: the page shows a part of the same list as "Overzicht".

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { EVENT_LIST_ANSWERS, SIGNUP_ROWS } from '@/materials/dashboard/events/EventPage/EventPage.stories';

import OwnSignupsPage from './OwnSignupsPage';

const meta: Meta<typeof OwnSignupsPage> = {
	title: 'Dashboard/Events/OwnSignupsPage',
	component: OwnSignupsPage,
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/evenementen/aanmeldingen/',
			},
		},
		msw: EVENT_LIST_ANSWERS,
		docs: {
			description: {
				component: '"Evenementen › Mijn aanmeldingen": the events the viewer signed up for or waits for, per month as a timeline (as rows on a phone), then the ones they went to.',
			},
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof OwnSignupsPage>;

export const Default: Story = {};

export const Empty: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/signups', () => HttpResponse.json(SIGNUP_ROWS.filter((row) => row.member_id !== 1))),
			...EVENT_LIST_ANSWERS,
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
