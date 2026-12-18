// Storybook stories for ProgrammeItemDialog: a part of a con's programme to change (Default), and a new part (NewPart).
// Mock Service Worker answers the host search, which asks nothing until two letters are typed. Never press "Opslaan" or
// "Toevoegen": they save.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { HOST_SEARCH_ANSWERS } from '@/materials/dashboard/events/AddStaffDialog/AddStaffDialog.stories';
import { CON_TODAY } from '@/materials/dashboard/start/ConDay/ConDay.stories';

import ProgrammeItemDialog from './ProgrammeItemDialog';

const meta: Meta<typeof ProgrammeItemDialog> = {
	title: 'Dashboard/Events/ProgrammeItemDialog',
	component: ProgrammeItemDialog,
	parameters: {
		dashboard: true,
		msw: HOST_SEARCH_ANSWERS,
		docs: {
			description: {
				component: '"Onderdeel toevoegen" and "Onderdeel aanpassen": one part of an event\'s programme, with its time, how long it takes, what it is, a line and a host found by name.',
			},
			story: {
				inline: false,
				height: '48rem',
			},
		},
	},
	args: {
		eventId: CON_TODAY.loaded.event.id,
		item: CON_TODAY.programme[0],
		days: CON_TODAY.days,
		hostNames: new Map(),
		onClose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof ProgrammeItemDialog>;

export const Default: Story = {};

export const NewPart: Story = {
	args: {
		item: undefined,
	},
};
