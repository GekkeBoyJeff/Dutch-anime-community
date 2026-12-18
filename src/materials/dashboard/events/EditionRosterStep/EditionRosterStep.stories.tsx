// Storybook stories for EditionRosterStep: the staff chooses its own blocks until a deadline (Default), and the event team
// fills the roster (TeamFills). The page keeps the con, so choosing here changes nothing.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { EDITION, EDITION_START } from '@/materials/dashboard/events/EditionCheckStep/EditionCheckStep.stories';

import EditionRosterStep from './EditionRosterStep';

const meta: Meta<typeof EditionRosterStep> = {
	title: 'Dashboard/Events/EditionRosterStep',
	component: EditionRosterStep,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The step "Rooster" of a con: who puts the staff in it, until when, how long a block is and how many stand in one.',
			},
		},
	},
	args: {
		form: EDITION,
		start: EDITION_START,
		onFormChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof EditionRosterStep>;

export const Default: Story = {};

export const TeamFills: Story = {
	args: {
		form: {
			...EDITION,
			conDraft: {
				...EDITION.conDraft,
				isTeamFillingRoster: true,
			},
		},
	},
};
