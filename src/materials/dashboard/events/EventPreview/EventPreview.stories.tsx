// Storybook stories for EventPreview: the side of the event form for the meetup, filled in but for its photo, with "Goed
// om te weten" and what is still needed to publish (Default), and the con of today with its photo, its day and blocks and
// the con-ticket note (Con).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { EMPTY_CON_DRAFT, EMPTY_EVENT_DRAFT } from '@/data/events/eventDraft';
import { formatDate, getDutchDay } from '@/lib/formatDates';
import { demoImage } from '@/materials/basics/Media/Media.stories';
import { getConDates } from '@/materials/dashboard/events/ConPlanning/ConPlanning';
import { CON_DRAFT } from '@/materials/dashboard/events/ConPlanning/ConPlanning.stories';
import { MEETUP } from '@/materials/dashboard/events/SignUpCard/SignUpCard.stories';
import { CON_EVENT } from '@/materials/dashboard/start/ConDay/ConDay.stories';

import EventPreview from './EventPreview';

const meta: Meta<typeof EventPreview> = {
	title: 'Dashboard/Events/EventPreview',
	component: EventPreview,
	parameters: {
		layout: 'padded',
		column: 5,
		docs: {
			description: {
				component: 'The side of the event form: how the event will look in the agenda while it is being filled in, for a con also its blocks per day, then what is still needed before it can be published.',
			},
		},
	},
	args: {
		// The meetup as the form holds it, filled in but for its photo.
		draft: {
			...EMPTY_EVENT_DRAFT,
			kind: MEETUP.event.kind,
			name: MEETUP.event.name,
			shortDescription: MEETUP.event.short_description ?? '',
			date: getDutchDay(MEETUP.startsAt),
			startTime: formatDate(MEETUP.startsAt, 'time'),
			place: MEETUP.event.place ?? '',
			hasLimit: true,
			limit: MEETUP.event.signup_limit,
			hasContribution: true,
			contribution: MEETUP.event.contribution ?? '',
			contributionEuros: MEETUP.event.contribution_cents === null ? null : MEETUP.event.contribution_cents / 100,
			bringAlong: 'Een spel dat je graag speelt',
			ageNote: 'Vanaf 16 jaar',
		},
		conDraft: EMPTY_CON_DRAFT,
		isPublished: false,
		missing: {
			whenAndWhere: false,
			photo: true,
		},
	},
};

export default meta;

type Story = StoryObj<typeof EventPreview>;

export const Default: Story = {};

export const Con: Story = {
	args: {
		// The con of today as the form holds it, with a photo just picked and its dates taken from its day.
		draft: {
			...EMPTY_EVENT_DRAFT,
			kind: 'con',
			name: CON_EVENT.event.name,
			shortDescription: CON_EVENT.event.short_description ?? '',
			place: CON_EVENT.event.place ?? '',
			photo: {
				file: new File([], 'animecon.webp'),
				previewUrl: demoImage.src,
			},
			...getConDates(CON_DRAFT),
		},
		conDraft: {
			...CON_DRAFT,
			isConTicketNeeded: true,
		},
		missing: {
			whenAndWhere: false,
			photo: false,
		},
	},
};
