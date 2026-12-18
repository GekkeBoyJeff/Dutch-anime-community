// Storybook stories for EventPreview: the side of the event form for the meetup, filled in but for its photo, with "Goed
// om te weten" and what is still needed to publish (Default), and a con with its photo, its days, its stand and the
// con-ticket note (Con).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { getDutchDay, getDutchTime } from '@/lib/formatDates';
import { demoImage } from '@/materials/basics/Media/Media.stories';
import { MEETUP } from '@/modules/events/components/SignUpCard/SignUpCard.stories';
import { EMPTY_CON_DRAFT } from '@/modules/events/data/editionDraft';
import { EMPTY_EVENT_DRAFT } from '@/modules/events/data/eventDraft';
import { CON_EVENT, CON_TODAY } from '@/modules/start/components/ConDay/ConDay.stories';

import EventPreview from './EventPreview';

const meta: Meta<typeof EventPreview> = {
	title: 'Dashboard/Events/EventPreview',
	component: EventPreview,
	parameters: {
		layout: 'padded',
		column: 5,
		docs: {
			description: {
				component: 'The side of the event form: how the event will look in the agenda while it is being filled in, then what is still needed before it can be published.',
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
			startTime: getDutchTime(MEETUP.startsAt),
			place: MEETUP.event.place ?? '',
			hasLimit: true,
			limit: MEETUP.event.signup_limit,
			hasContribution: true,
			contribution: MEETUP.event.contribution ?? '',
			contributionEuros: MEETUP.event.contribution_cents === null ? null : MEETUP.event.contribution_cents / 100,
			bringAlong: 'Een spel dat je graag speelt',
			minimumAge: 18,
		},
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
		// The con of today as the steps hold it, with a photo just picked.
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
		},
		conDraft: {
			...EMPTY_CON_DRAFT,
			days: CON_TODAY.days,
			stand: 'B12',
			isConTicketNeeded: true,
		},
		missing: undefined,
	},
};
