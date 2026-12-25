import { fn } from 'storybook/test';

import { EDITION, EDITION_START } from '@/modules/events/eventsStoryData';

import EditionRosterStep from './EditionRosterStep';

const meta = {
	title: 'Dashboard/Events/EditionRosterStep',
	component: EditionRosterStep,
	args: {
		form: EDITION,
		start: EDITION_START,
		onFormChange: fn(),
	},
};

export default meta;

export const Default = {};

export const TeamFills = {
	args: {
		form: {
			...EDITION,
			conDraft: {
				...EDITION.conDraft,
				team_fills_roster: true,
			},
		},
	},
};
