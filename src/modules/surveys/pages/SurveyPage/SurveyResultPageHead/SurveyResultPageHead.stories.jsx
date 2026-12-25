import { PAGES, RESULT_PAGES } from '@/modules/surveys/surveysStoryData';

import SurveyResultPageHead from './SurveyResultPageHead';

const meta = {
	title: 'Dashboard/Surveys/SurveyResultPageHead',
	component: SurveyResultPageHead,
	args: {
		item: RESULT_PAGES[1],
		pages: PAGES,
	},
};

export default meta;

export const Default = {};
