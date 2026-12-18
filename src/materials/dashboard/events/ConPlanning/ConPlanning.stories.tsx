// Storybook stories for ConPlanning: the con's part of the event form, filled in from the con of today, with its day,
// its roster settings, its staff with someone without an account, and what the staff needs to know on the day
// (Default). On a phone each day and the roster settings open in a sheet. Mock Service Worker answers the member search
// of "Staff toevoegen".

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { HOST_SEARCH_ANSWERS } from '@/materials/dashboard/events/AddStaffDialog/AddStaffDialog.stories';
import { STAND_FRIEND } from '@/materials/dashboard/events/StaffTab/StaffTab.stories';
import { CON_TODAY } from '@/materials/dashboard/start/ConDay/ConDay.stories';

import ConPlanning from './ConPlanning';
import type { ConDraft } from './ConPlanning';

const { settings } = CON_TODAY;

// The con of today in the form, as the plan form fills it in from the saved con: its day, its staff, its roster
// settings and the facts of the day. Signing up stays open until the con begins, and the setting up has no time yet.
export const CON_DRAFT: ConDraft = {
	conventionId: settings.convention_id,
	days: CON_TODAY.days.map((day) => ({
		id: day.id,
		day: day.day,
		opensAt: day.opensAt,
		closesAt: day.closesAt,
	})),
	staff: [...CON_TODAY.staff, STAND_FRIEND].map((person) => ({
		id: person.id,
		memberId: person.memberId,
		name: person.name,
		avatarUrl: person.avatarUrl,
	})),
	blockMinutes: settings.block_minutes,
	minPerBlock: settings.min_per_block,
	maxPerBlock: settings.max_per_block,
	signupClosesAt: '',
	setupAt: '',
	staffEntrance: settings.staff_entrance ?? '',
	stand: settings.stand ?? '',
	isConTicketNeeded: settings.needs_con_ticket,
	ticketUrl: settings.ticket_url ?? '',
	isTeamFillingRoster: settings.team_fills_roster,
};

const meta: Meta<typeof ConPlanning> = {
	title: 'Dashboard/Events/ConPlanning',
	component: ConPlanning,
	// CON_DRAFT is shared data, not a story: the preview beside the form shows the same con.
	excludeStories: ['CON_DRAFT'],
	parameters: {
		layout: 'padded',
		// "Staff toevoegen" searches members with a query of its own.
		dashboard: true,
		msw: HOST_SEARCH_ANSWERS,
		docs: {
			description: {
				component: 'The parts of the event form that only a con has: the days with their own opening hours, the roster (block length, until when the staff signs up, the minimum and maximum per block), the staff, what the staff needs to know on the day, and whether visitors need their own con ticket. The page saves them with the event.',
			},
			story: {
				inline: false,
				height: '56rem',
			},
		},
	},
	args: {
		value: CON_DRAFT,
		onValueChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof ConPlanning>;

export const Default: Story = {};
