// Storybook stories for EditionCheckStep: a con with everything filled in (Default), and one that still misses its days
// (Missing). The page keeps the con, so "Klaar" in a dialog here changes nothing.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { demoImage } from '@/materials/basics/Media/Media.stories';
import { EDITION_DAYS } from '@/modules/events/components/EditionDaysStep/EditionDaysStep.stories';
import { EMPTY_CON_DRAFT } from '@/modules/events/data/editionDraft';
import type { EditionDraft, NewEditionStart } from '@/modules/events/data/editionDraft';
import { EMPTY_EVENT_DRAFT } from '@/modules/events/data/eventDraft';
import { findMissingParts } from '@/modules/events/lib/describeEdition';

import EditionCheckStep from './EditionCheckStep';

// A con of a convention, filled in. The steps "Naam en foto" and "Rooster" show the same con.
export const EDITION: EditionDraft = {
	draft: {
		...EMPTY_EVENT_DRAFT,
		kind: 'con',
		name: 'Animecon Winter 2027',
		shortDescription: 'De DAC-stand op Animecon.',
		place: 'Den Haag',
	},
	conDraft: {
		...EMPTY_CON_DRAFT,
		conventionId: 1,
		days: EDITION_DAYS,
		staff: [
			{
				memberId: 1,
				name: 'Name Surname',
			},
			{ name: 'Friend Surname' },
		],
		signupClosesAt: '2027-12-07T23:59',
		stand: 'B12',
		staffEntrance: 'Hal 2',
	},
	programme: [
		{
			key: 'quiz',
			dayIndex: 1,
			startsAt: '15:00',
			endsAt: '15:45',
			title: 'Quiz',
			place: 'Zaal 3',
			isStaffOnly: false,
		},
	],
};

// The convention it is an edition of; there was no edition before.
export const EDITION_START: NewEditionStart = {
	convention: {
		id: 1,
		name: 'Animecon',
		place: 'Den Haag',
		shortName: 'AC',
		colour: 'plum',
		picture: { previewUrl: demoImage.src },
	},
};

const WITHOUT_DAYS: EditionDraft = {
	...EDITION,
	conDraft: {
		...EDITION.conDraft,
		days: [],
	},
	programme: [],
};

const meta: Meta<typeof EditionCheckStep> = {
	title: 'Dashboard/Events/EditionCheckStep',
	component: EditionCheckStep,
	// EDITION and EDITION_START are shared data, not stories.
	excludeStories: ['EDITION', 'EDITION_START'],
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The step "Controleren" of a con, and what a published con opens on to be changed: every part with "Aanpassen", marked when it still misses something, and beside it how the con stands in the agenda.',
			},
		},
	},
	args: {
		form: EDITION,
		start: EDITION_START,
		missing: [],
		buildStepUrl: (step) => `#${step}`,
		onFormChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof EditionCheckStep>;

export const Default: Story = {};

export const Missing: Story = {
	args: {
		form: WITHOUT_DAYS,
		missing: findMissingParts(WITHOUT_DAYS, true),
	},
};
