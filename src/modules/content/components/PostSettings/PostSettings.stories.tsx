// Storybook stories for PostSettings: the settings of a news post "Van DAC" about a coming meetup (Default), of a news
// post with a partner who pays for it (Partnership), and of a thank-you post with the switches for what goes on it
// (ThankYou).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { formatDaysWithMonth } from '@/lib/formatDates';
import { NEWS_POST, PARTNER_POST, PARTNERSHIP_ROW, THANK_YOU_POST } from '@/modules/content/pages/PostPage/PostPage.stories';
import { EVENTS } from '@/modules/events/pages/EventPage/EventPage.stories';
import { CON_EVENT } from '@/modules/start/components/ConDay/ConDay.stories';

import PostSettings from './PostSettings';
import type { EventOption } from './PostSettings';

// The events a post can be about, as the post's loader names them with their days: the meetup far ahead and the con of
// today.
const EVENT_OPTIONS: EventOption[] = [EVENTS[1], CON_EVENT.event].map((event) => {
	const days = formatDaysWithMonth(event.starts_at, event.ends_at ?? event.starts_at);

	return {
		id: event.id,
		name: event.name,
		days,
		label: `${event.name} · ${days}`,
	};
});

const meta: Meta<typeof PostSettings> = {
	title: 'Dashboard/Content/PostSettings',
	component: PostSettings,
	parameters: {
		layout: 'padded',
		dashboard: true,
		column: 4,
		docs: {
			description: {
				component: 'The settings of a post, beside it in the editor and in a sheet on a phone: where it stands, from whom it is, its event or partner, a paid partnership, and where the post appears on the site.',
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
