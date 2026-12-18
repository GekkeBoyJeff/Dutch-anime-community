// Storybook stories for BlockEventField: the field of the block "Evenement in detail" with the coming meetup chosen,
// the published events to choose from and the draft left out (Default), and the field when the events do not load
// (Failed). Mock Service Worker answers the events "Inhoud" chooses from.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import { EVENT_ROWS } from '@/materials/dashboard/events/EventPage/EventPage.stories';

import BlockEventField from './BlockEventField';

// The events "Inhoud" chooses from, newest first as eventChoicesQuery asks them: the events of "Evenementen", with a
// meetup far ahead, a draft, and the cons and evenings that were.
export const EVENT_CHOICES = EVENT_ROWS.toSorted((first, second) => (second.starts_at ?? '').localeCompare(first.starts_at ?? ''));

const meta: Meta<typeof BlockEventField> = {
	title: 'Dashboard/Content/BlockEventField',
	component: BlockEventField,
	excludeStories: ['EVENT_CHOICES'],
	parameters: {
		layout: 'padded',
		dashboard: true,
		msw: [
			http.get('*/rest/v1/events', () => HttpResponse.json(EVENT_CHOICES)),
		],
		docs: {
			description: {
				component: 'The field of the block "Evenement in detail": which published event it shows, chosen by name and date, the coming ones first. A draft is not in the list, because the site only shows published events.',
			},
			story: {
				inline: false,
				height: '24rem',
			},
		},
	},
	args: {
		label: 'Evenement',
		hint: 'Een gepubliceerd evenement, komend of geweest.',
		value: 'meetup-utrecht',
		disabled: false,
		onChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof BlockEventField>;

export const Default: Story = {};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
