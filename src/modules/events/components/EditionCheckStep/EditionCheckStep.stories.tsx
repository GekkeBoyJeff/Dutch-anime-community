// Storybook stories for EditionCheckStep: a con with everything filled in (Default), and one that still misses its days
// (Missing). The page keeps the con, so "Klaar" in a dialog here changes nothing.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { demoImage } from '@/materials/materialsStoryData';
import type { EditionDraft } from '@/modules/events/data/editionDraft';
import { EDITION, EDITION_DAYS, EDITION_START } from '@/modules/events/eventsStoryData';
import { findMissingParts } from '@/modules/events/lib/describeEdition';

import EditionCheckStep from './EditionCheckStep';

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
