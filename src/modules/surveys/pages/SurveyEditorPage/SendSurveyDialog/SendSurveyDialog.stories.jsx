import { fn } from 'storybook/test';

import { EDITOR_SURVEY, PAGES } from '@/modules/surveys/surveysStoryData';

import SendSurveyDialog from './SendSurveyDialog';

const meta = {
	title: 'Dashboard/Surveys/SendSurveyDialog',
	component: SendSurveyDialog,
	args: {
		onClose: fn(),
		onFlush: fn(),
	},
	parameters: {
		layout: 'fullscreen',
		docs: {
			// An open dialog covers the page, so each story gets its own frame on the docs page.
			story: {
				inline: false,
				iframeHeight: 720,
			},
		},
	},
};

export default meta;

export const Default = {
	args: {
		survey: EDITOR_SURVEY,
		pages: PAGES,
		items: [
			{
				value: 'everyone',
				label: 'Alle leden',
				description: 'Iedereen',
				icon: 'users',
			},
			{
				value: 'scanned',
				label: 'Wie op de con was',
				description: 'Dutch Comic Con zomer',
				icon: 'calendar',
			},
			{
				value: 'con_staff',
				label: 'De staff',
				description: '38 mensen',
				icon: 'users',
			},
		],
		isSaving: false,
	},
};
