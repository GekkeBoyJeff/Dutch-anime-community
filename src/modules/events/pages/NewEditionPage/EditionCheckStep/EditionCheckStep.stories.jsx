import { fn } from 'storybook/test';

import { EDITION, EDITION_START } from '@/modules/events/eventsStoryData';
import { findMissingParts } from '@/modules/events/pages/NewEditionPage/describeEdition';

import EditionCheckStep from './EditionCheckStep';

const WITHOUT_DAYS = {
	...EDITION,
	conDraft: {
		...EDITION.conDraft,
		days: [],
	},
	programme: [],
};

const meta = {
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

export const Default = {};

export const Missing = {
	args: {
		form: WITHOUT_DAYS,
		missing: findMissingParts(WITHOUT_DAYS, true),
	},
};
