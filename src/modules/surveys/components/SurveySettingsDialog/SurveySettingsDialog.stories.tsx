import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import SurveySettingsDialog from './SurveySettingsDialog';

const meta: Meta<typeof SurveySettingsDialog> = {
	title: 'Dashboard/Surveys/SurveySettingsDialog',
	component: SurveySettingsDialog,
	parameters: {
		docs: {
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
