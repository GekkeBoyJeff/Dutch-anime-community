// What: the addresses of the surveys: their list in the dashboard, the editor of a draft, one sent survey's page with
// each of its tabs, the answers to one of its questions (with the filters the results had on), and the page on the site
// where a member fills it in; and reading those filters back from an address.
// Why: the menu, "Inhoud › Enquêtes", a con's "Enquête" tab, Start and the site link to the same places, so each address
// is built once, and the page of one question's answers reads its filters the way they were written.
// Use: buildSurveyEditorUrl(survey.id), buildSurveyPageUrl(survey.id), buildSurveyPageUrl(survey.id, 'vragen'),
// buildSurveyAnswersUrl(survey.id, question.key, filters), readSurveyFilters(searchParams),
// buildSiteUrl(buildSurveyFillUrl(survey.id)) for the link to share.

import { SURVEY_CONDITION_OPERATORS } from '@/lib/surveys/surveyPages';
import type { SurveyCondition } from '@/lib/surveys/surveyPages';

// "Inhoud › Enquêtes": every survey.
export const SURVEYS_URL = '/dashboard/inhoud/enquetes/';

// The three tabs of a sent survey, as &deel= in its address says them; "resultaten" is the page without one.
export type SurveyResultsPart = 'resultaten' | 'vragen' | 'wie';

// The address of a draft's editor, over the whole screen. One static page reads ?id=, as below.
export const buildSurveyEditorUrl = (surveyId: number): string => `${SURVEYS_URL}bewerken/?id=${surveyId}`;

// The address of a sent survey's page in the dashboard, or of one of its tabs. One static page reads ?id= and &deel=,
// because the site is a static export and the surveys are made after it is built.
export const buildSurveyPageUrl = (surveyId: number, part: SurveyResultsPart = 'resultaten'): string => {
	const url = `${SURVEYS_URL}enquete/?id=${surveyId}`;

	return part === 'resultaten' ? url : `${url}&deel=${part}`;
};

// The address of every answer to one open question of a survey, by the question's key. With filters, the page counts
// and shows only the responses that gave those answers, as the results did where "Alle 64" was pressed: each filter is
// one &filter=<question key>:<operator>:<answers>, such as &filter=at-stand:is:0.
export const buildSurveyAnswersUrl = (surveyId: number, questionKey: string, filters: SurveyCondition[] = []): string => {
	const filterParts = filters.map((filter) => `&filter=${encodeURIComponent(filter.questionKey)}:${filter.operator}:${filter.values.join(',')}`);

	return `${SURVEYS_URL}enquete/antwoorden/?id=${surveyId}&vraag=${encodeURIComponent(questionKey)}${filterParts.join('')}`;
};

// The filters an address of buildSurveyAnswersUrl() holds. One written another way (typed by hand) is left out, so the
// database only ever gets conditions in the shape it checks.
export const readSurveyFilters = (searchParams: URLSearchParams): SurveyCondition[] => searchParams.getAll('filter').flatMap((written) => {
	const [questionKey, operator, answers = ''] = written.split(':');
	const knownOperator = SURVEY_CONDITION_OPERATORS.find((each) => each === operator);
	const values = answers === '' ? [] : answers.split(',').map(Number);

	if (!questionKey || !knownOperator || !values.every(Number.isInteger)) {
		return [];
	}

	return [{
		questionKey,
		operator: knownOperator,
		values,
	}];
});

// The address on the site where a member fills the survey in; the database writes the same one into the notification
// that send_survey() sends.
export const buildSurveyFillUrl = (surveyId: number): string => `/enquete/?id=${surveyId}`;
