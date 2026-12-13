// Storybook stories for PostSettings: the settings of a news post "Van DAC" about a coming meetup (Default), of a news
// post with a partner who pays for it (Partnership), and of a thank-you post with the switches for what goes on it
// (ThankYou). "Logo uploaden" opens the media library, whose photos Mock Service Worker answers.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import { formatDaysWithMonth } from '@/lib/formatDates';
import { MEDIA } from '@/materials/dashboard/content/MediaPage/MediaPage.stories';
import { NEWS_POST, PARTNER_POST, PARTNERSHIP_ROW, THANK_YOU_POST } from '@/materials/dashboard/content/PostPage/PostPage.stories';
import { EVENTS } from '@/materials/dashboard/events/EventPage/EventPage.stories';
import { CON_EVENT } from '@/materials/dashboard/start/ConDay/ConDay.stories';

import PostSettings from './PostSettings';
import type { EventOption } from './PostSettings';

// The events a post can be about, as the post's loader names them with their days: the meetup far ahead and the con of
// today.
const EVENT_OPTIONS: EventOption[] = [EVENTS[1], CON_EVENT.event].map((event) => ({
	id: event.id,
	name: event.name,
	label: `${event.name} · ${formatDaysWithMonth(event.starts_at, event.ends_at ?? event.starts_at)}`,
}));

const meta: Meta<typeof PostSettings> = {
	title: 'Dashboard/Content/PostSettings',
	component: PostSettings,
	parameters: {
		layout: 'padded',
		dashboard: true,
		column: 4,
		msw: [
			http.get('*/rest/v1/media', () => HttpResponse.json(MEDIA)),
		],
		docs: {
			description: {
				component: 'The settings of a post, beside it in the editor and in a sheet on a phone: from whom it is, its event or partner, a paid partnership, and where the post appears on the site.',
			},
			story: {
				inline: false,
				height: '48rem',
			},
		},
	},
	args: {
		post: NEWS_POST,
		partnership: null,
		events: EVENT_OPTIONS,
		canEdit: true,
		onChange: fn(),
		onPartnershipChange: fn(),
		onChooseEvent: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof PostSettings>;

export const Default: Story = {};

export const Partnership: Story = {
	args: {
		post: PARTNER_POST,
		partnership: {
			amountCents: PARTNERSHIP_ROW.amount_cents,
			liveUntil: PARTNERSHIP_ROW.live_until,
		},
	},
};

export const ThankYou: Story = {
	args: {
		post: THANK_YOU_POST,
	},
};
