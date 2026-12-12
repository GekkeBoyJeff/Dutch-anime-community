// Storybook stories for OwnEvents: "Je evenementen" with the weekly evening you signed up for and a meetup where you
// wait as second on the list (Default), without anything you signed up for (Empty), and when loading fails (Failed).
// Mock Service Worker answers the events and the sign-ups.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import OwnEvents from './OwnEvents';

// The events as the events table gives them (every column). A weekly evening shows at its next time, so it stays to
// come; the meetup lies far ahead for the same reason, and asks € 3 at the door. Neither is a con, so no staff or
// roster is asked for, and neither has a photo, so no picture is asked from storage. `as const` keeps each kind and
// status as the word it is, so the stories of "Evenementen" can take the meetup as an event row.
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

const meta: Meta<typeof OwnEvents> = {
	title: 'Dashboard/Me/OwnEvents',
	component: OwnEvents,
	// EVENTS and SIGNUPS are shared data, not stories: OwnOverviewPage answers with them too.
	excludeStories: ['EVENTS', 'SIGNUPS'],
	parameters: {
		layout: 'padded',
		dashboard: true,
		msw: [
			http.get('*/rest/v1/events', () => HttpResponse.json(EVENTS)),
			http.get('*/rest/v1/signups', () => HttpResponse.json(SIGNUPS)),
		],
		docs: {
			description: {
				component: '"Je evenementen" on "Jij › Overzicht": the coming events you signed up for or wait for, as short rows, with a link to the agenda. It is a part of the events list the pages of "Evenementen" load, so the rows read the same there.',
			},
			story: {
				inline: false,
				height: '24rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof OwnEvents>;

export const Default: Story = {};

export const Empty: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/events', () => HttpResponse.json(EVENTS)),
			http.get('*/rest/v1/signups', () => HttpResponse.json([])),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
