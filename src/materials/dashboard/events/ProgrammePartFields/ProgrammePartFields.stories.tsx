// Storybook stories for ProgrammePartFields: a part of a con with its times, its place and its host (Default), and a new
// part of a meetup, which has no staff to keep it to (New). Mock Service Worker answers the host search, which asks
// nothing until two letters are typed. The page keeps the part, so choosing here changes nothing.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { HOST_SEARCH_ANSWERS } from '@/materials/dashboard/events/AddStaffDialog/AddStaffDialog.stories';

import ProgrammePartFields from './ProgrammePartFields';

const meta: Meta<typeof ProgrammePartFields> = {
	title: 'Dashboard/Events/ProgrammePartFields',
	component: ProgrammePartFields,
	parameters: {
		layout: 'padded',
		column: 5,
		dashboard: true,
		msw: HOST_SEARCH_ANSWERS,
		docs: {
			description: {
				component: 'The fields of one part of a programme: what, from when until when, where, whether only the staff sees it, and a host found by name.',
			},
		},
	},
	args: {
		value: {
			startsAt: '13:00',
			endsAt: '13:30',
			title: 'Meet & greet',
			place: 'Zaal 2',
			isStaffOnly: false,
			host: {
				id: 4,
				name: 'Name Surname',
			},
		},
		day: '2027-12-11',
		canBeStaffOnly: true,
		onValueChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof ProgrammePartFields>;

export const Default: Story = {};

export const New: Story = {
	args: {
		value: {
			startsAt: '',
			endsAt: '',
			title: '',
			place: '',
			isStaffOnly: false,
		},
		day: undefined,
		canBeStaffOnly: false,
	},
};
