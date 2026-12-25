import { fn } from 'storybook/test';

import { CON_TODAY, HOST_SEARCH_ANSWERS } from '@/modules/events/eventsStoryData';

import ProgrammeItemDialog from './ProgrammeItemDialog';

const meta = {
	title: 'Dashboard/Events/ProgrammeItemDialog',
	component: ProgrammeItemDialog,
	parameters: {
		dashboard: true,
		msw: HOST_SEARCH_ANSWERS,
		docs: {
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

export const Default = {};

export const NewPart = {
	args: {
		item: undefined,
	},
};
