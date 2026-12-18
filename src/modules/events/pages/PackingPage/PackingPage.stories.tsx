// Storybook stories for PackingPage: "Meenemen" of the con of today for someone on its staff who is also on the event
// team, with the whole list, their own two things and "Iets toevoegen" (Default), a con with nothing on the list yet
// (Empty), a con that does not exist (Missing), and the page when loading fails (Failed). Mock Service Worker answers
// the con with its staff and packing list. Never tick a box, press "Toevoegen" or a bin: they save (packing_list).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { EVENT_LIST_ANSWERS } from '@/modules/events/pages/EventPage/EventPage.stories';

import PackingPage from './PackingPage';

const meta: Meta<typeof PackingPage> = {
	title: 'Dashboard/Events/PackingPage',
	component: PackingPage,
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/evenementen/meenemen/',
				query: { id: '3' },
			},
		},
		msw: EVENT_LIST_ANSWERS,
		docs: {
			description: {
				component: '"Meenemen" of a con: what its staff brings and who brings it. Everyone ticks only their own things, because only who brings a thing knows it is packed; the event team adds and removes things.',
			},
			story: {
				inline: false,
				height: '48rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof PackingPage>;

export const Default: Story = {};

export const Empty: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/packing_list', () => HttpResponse.json([])),
			...EVENT_LIST_ANSWERS,
		],
	},
};

export const Missing: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/programme_items', () => HttpResponse.json([])),
			...EVENT_LIST_ANSWERS,
		],
		nextjs: {
			navigation: {
				query: { id: '99' },
			},
		},
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
