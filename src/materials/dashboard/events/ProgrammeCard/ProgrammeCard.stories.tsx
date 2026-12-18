// Storybook stories for ProgrammeCard: the programme of a meetup as members read it on the event's page (Default), and
// the same programme as the event team changes it, with "Onderdeel toevoegen" and the ⋯ menu on each part (Editable), and
// the programme of a con, per day and with a part for the staff only (Con).
// Mock Service Worker answers the host search of the dialog, which asks nothing until two letters are typed. Never
// press "Eerder", "Later" or "Verwijderen" in the ⋯ menu: they save at once.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { HOST_SEARCH_ANSWERS } from '@/materials/dashboard/events/AddStaffDialog/AddStaffDialog.stories';
import { CON_TODAY } from '@/materials/dashboard/start/ConDay/ConDay.stories';
import type { Tables } from '@/types/database.types';

import ProgrammeCard from './ProgrammeCard';

// The programme of the meetup, in order of time, as the programme_items table gives it: one part hosted by Second
// Member, two without a host.
export const PROGRAMME: Tables<'programme_items'>[] = [
	{
		id: 81,
		event_id: 2,
		day: null,
		is_staff_only: false,
		starts_at: '13:00:00',
		duration_minutes: 60,
		title: 'Kennismaken',
		note: 'Bij de ingang',
		host_member_id: null,
	},
	{
		id: 82,
		event_id: 2,
		day: null,
		is_staff_only: false,
		starts_at: '14:00:00',
		duration_minutes: 90,
		title: 'Anime-quiz',
		note: null,
		host_member_id: 2,
	},
	{
		id: 83,
		event_id: 2,
		day: null,
		is_staff_only: false,
		starts_at: '15:30:00',
		duration_minutes: 90,
		title: 'Bordspellen',
		note: 'Neem er gerust een mee',
		host_member_id: null,
	},
];

// The names of the hosts, by member id, as event_people() gives them to the event's page.
export const HOST_NAMES = new Map([[2, 'Second Member']]);

const meta: Meta<typeof ProgrammeCard> = {
	title: 'Dashboard/Events/ProgrammeCard',
	component: ProgrammeCard,
	// PROGRAMME and HOST_NAMES are shared data, not stories: EventTeamOverview and EventPage show the same programme.
	excludeStories: ['PROGRAMME', 'HOST_NAMES'],
	parameters: {
		layout: 'padded',
		// Adding, moving and removing a part save by themselves, and the host search reads a query.
		dashboard: true,
		msw: HOST_SEARCH_ANSWERS,
		docs: {
			description: {
				component: 'The programme of an event: per part its time, what happens, a line under it and who hosts it. Members read it on the event\'s page; the event team adds parts with a host from the community, and changes, moves and removes them from the ⋯ menu.',
			},
			story: {
				inline: false,
				height: '32rem',
			},
		},
	},
	args: {
		eventId: 2,
		items: PROGRAMME,
		hostNames: HOST_NAMES,
		isEditable: false,
	},
};

export default meta;

type Story = StoryObj<typeof ProgrammeCard>;

export const Default: Story = {};

export const Editable: Story = {
	args: {
		isEditable: true,
	},
};

export const Con: Story = {
	args: {
		eventId: CON_TODAY.loaded.event.id,
		days: CON_TODAY.days,
		items: [
			{
				...CON_TODAY.programme[0]!,
				id: 62,
				starts_at: '09:00:00',
				title: 'Opbouw',
				note: null,
				is_staff_only: true,
			},
			...CON_TODAY.programme,
		],
		isEditable: true,
	},
};
