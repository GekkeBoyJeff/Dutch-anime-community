// Storybook stories for ConventionPicker: the choice of the convention a con is an edition of, with "Nieuwe conventie"
// for whoever may change Cons and "Geen conventie" chosen, as a new con starts, over the four conventions the
// conventions table answers (Default), without any convention yet (Empty), and when loading fails (Failed). Mock
// Service Worker answers the conventions and who keeps their contact. Never press "Maken" under "Nieuwe conventie": it
// saves.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import { CONS_PEOPLE, CONVENTIONS } from '@/materials/dashboard/cons/ConsPage/ConsPage.stories';

import ConventionPicker from './ConventionPicker';

const meta: Meta<typeof ConventionPicker> = {
	title: 'Dashboard/Cons/ConventionPicker',
	component: ConventionPicker,
	args: {
		value: null,
		onValueChange: fn(),
	},
	parameters: {
		layout: 'padded',
		dashboard: true,
		msw: [
			http.get('*/rest/v1/conventions', () => HttpResponse.json(CONVENTIONS)),
			http.post('*/rest/v1/rpc/cons_people', () => HttpResponse.json(CONS_PEOPLE)),
		],
		docs: {
			description: {
				component: 'In the event form of a con: which convention it is an edition of, with a search, "Nieuwe conventie" on top for whoever may change Cons, and "Geen conventie" for a one-off con. It loads the conventions itself; the form saves the choice with the con.',
			},
			story: {
				inline: false,
				height: '32rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof ConventionPicker>;

export const Default: Story = {};

export const Empty: Story = {
	parameters: {
		msw: [http.get('*/rest/v1/conventions', () => HttpResponse.json([]))],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
