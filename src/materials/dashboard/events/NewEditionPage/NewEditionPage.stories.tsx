// Storybook stories for NewEditionPage: "Nieuwe editie" from Evenementen, on the first step with the conventions to
// choose from (Default), and from a convention (?conventie=), on "Naam en dagen" with its newest edition to take over
// from (FromConvention), and on each later step as its address names it (?stap=), as after a reload, with the days not
// chosen yet; in "Controleren" the newest edition has no photo, so the step asks for one. "Naam en dagen" of a con
// without a convention also asks its place (WithoutConvention). A step's links do not move a story, so each step has
// its own. Mock Service Worker answers the conventions, and the newest edition as the plan form loads it: its event,
// address, programme, settings, days and staff. Never press "Publiceren" or "Opslaan als concept": they save.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { CONS_PEOPLE, CONVENTIONS } from '@/materials/dashboard/cons/ConsPage/ConsPage.stories';
import { EVENT_ANSWERS } from '@/materials/dashboard/events/EventPage/EventPage.stories';
import { CON_EVENT } from '@/materials/dashboard/start/ConDay/ConDay.stories';

import NewEditionPage from './NewEditionPage';

// The conventions as the first step's list asks them, and the convention of the con the event answers hold as "Nieuwe
// editie" of one convention asks it (id=eq.…, with its editions).
const CONVENTION_ANSWER = http.get('*/rest/v1/conventions', ({ request }) => {
	if (!new URL(request.url).searchParams.has('id')) {
		return HttpResponse.json(CONVENTIONS);
	}

	return HttpResponse.json([
		{
			name: 'Animecon',
			place: 'Den Haag',
			con_editions: [
				{
					events: {
						id: CON_EVENT.event.id,
						name: CON_EVENT.event.name,
						starts_at: CON_EVENT.event.starts_at,
					},
				},
			],
		},
	]);
});

const meta: Meta<typeof NewEditionPage> = {
	title: 'Dashboard/Events/NewEditionPage',
	component: NewEditionPage,
	parameters: {
		dashboard: true,
		dashboardFrame: true,
		msw: [
			CONVENTION_ANSWER,
			http.post('*/rest/v1/rpc/cons_people', () => HttpResponse.json(CONS_PEOPLE)),
			...EVENT_ANSWERS,
		],
		docs: {
			description: {
				component: '"Nieuwe editie": a new edition of a con in five steps. Which con, its name and days with the opening hours of last time, the roster taken over with until when the staff signs up, who helps (last time\'s staff to tick), and a check before it is published or saved as a draft.',
			},
			story: {
				inline: false,
				height: '56rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof NewEditionPage>;

export const Default: Story = {};

export const FromConvention: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { conventie: '1' },
			},
		},
	},
};

export const Roster: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: {
					conventie: '1',
					stap: 'rooster',
				},
			},
		},
	},
};

export const Staff: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: {
					conventie: '1',
					stap: 'staff',
				},
			},
		},
	},
};

export const Check: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: {
					conventie: '1',
					stap: 'controleren',
				},
			},
		},
	},
};

export const WithoutConvention: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { stap: 'dagen' },
			},
		},
	},
};
