// Storybook stories for SurveySettingsDialog: "Instellingen" of a draft with its title, two ways to fill it in and its
// closing day (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import SurveySettingsDialog from './SurveySettingsDialog';

const meta: Meta<typeof SurveySettingsDialog> = {
	title: 'Dashboard/Surveys/SurveySettingsDialog',
	component: SurveySettingsDialog,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: '"Instellingen" of a survey draft in one dialog: its title, the ways it can be filled in (at least one) and the last day answers come in. The "Instellingen" card of the editor opens it; without a draft it is closed.',
			},
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
	args: {
		draft: {
			title: 'Hoe was de meetup?',
			fillModes: ['anonymous', 'discord_name'],
			closesOn: '2099-01-31',
		},
		onDraftChange: fn(),
		onSave: fn(),
		onClose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof SurveySettingsDialog>;

export const Default: Story = {};
