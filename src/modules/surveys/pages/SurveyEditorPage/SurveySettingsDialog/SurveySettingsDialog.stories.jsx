import { fn } from 'storybook/test';

import { EDITOR_SURVEY } from '@/modules/surveys/surveysStoryData';

import SurveySettingsDialog from './SurveySettingsDialog';

const meta = {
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
		open: true,
		survey: {
			...EDITOR_SURVEY,
			title: 'Hoe was de meetup?',
			fill_modes: ['anonymous', 'discord_name'],
			closes_on: '2099-01-31',
		},
		onClose: fn(),
	},
};

export default meta;

export const Default = {};
