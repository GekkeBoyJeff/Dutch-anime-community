import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { EDITION, EDITION_START } from '@/modules/events/eventsStoryData';

import EditionRosterStep from './EditionRosterStep';

const meta: Meta<typeof EditionRosterStep> = {
	title: 'Dashboard/Events/EditionRosterStep',
	component: EditionRosterStep,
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
