import { fn } from 'storybook/test';

import { PAGES } from '@/modules/surveys/surveysStoryData';

import SurveyPageHead from './SurveyPageHead';

const meta = {
	title: 'Dashboard/Surveys/SurveyPageHead',
	component: SurveyPageHead,
	parameters: {
		column: 4,
	},
	args: {
		page: PAGES[1],
		pages: PAGES,
		place: 1,
		onItemsChange: fn(),
		onOpenRule: fn(),
	},
};

export default meta;

export const Default = {};

export const Sent = {
	args: {
		onItemsChange: undefined,
	},
};
