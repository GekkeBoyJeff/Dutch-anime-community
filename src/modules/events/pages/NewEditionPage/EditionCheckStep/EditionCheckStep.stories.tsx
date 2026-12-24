import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { demoImage } from '@/materials/materialsStoryData';
import type { EditionDraft } from '@/modules/events/data/editionDraft';
import { EDITION, EDITION_DAYS, EDITION_START } from '@/modules/events/eventsStoryData';
import { findMissingParts } from '@/modules/events/pages/NewEditionPage/describeEdition';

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
