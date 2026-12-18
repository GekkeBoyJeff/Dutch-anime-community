// Storybook stories for EditionStaffStep: last time's staff with some of them ticked, one without an account
// (Default), and a convention without an edition, where there is only the search (WithoutLatest). Mock Service Worker
// answers the search, which starts at two letters. The page keeps who is chosen, so ticking here changes nothing.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import type { PickedStaff } from '@/materials/dashboard/events/AddStaffDialog/AddStaffDialog';
import { HOST_SEARCH_ANSWERS } from '@/materials/dashboard/events/AddStaffDialog/AddStaffDialog.stories';

import EditionStaffStep from './EditionStaffStep';

const LATEST_STAFF: PickedStaff[] = [
	{
		memberId: 1,
		name: 'Name Surname',
		rank: 'event_manager',
	},
	{
		memberId: 2,
		name: 'Second Member',
		rank: 'stand_staff',
	},
	{
		name: 'Friend Surname',
	},
];

const meta: Meta<typeof EditionStaffStep> = {
	title: 'Dashboard/Events/EditionStaffStep',
	component: EditionStaffStep,
	parameters: {
		layout: 'padded',
		dashboard: true,
		msw: HOST_SEARCH_ANSWERS,
		docs: {
			description: {
				component: 'The step "Staff" of a new edition of a con: who helped last time, to tick, and a search for anyone else: a member, or a name that is added as someone without an account.',
			},
		},
	},
	args: {
		value: LATEST_STAFF.slice(0, 2),
		latest: {
			name: 'Zomer 2027',
			staff: LATEST_STAFF,
		},
		ownMemberId: 1,
		onValueChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof EditionStaffStep>;

export const Default: Story = {};

export const WithoutLatest: Story = {
	args: {
		value: [],
		latest: undefined,
	},
};
