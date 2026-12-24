// What: the addresses of the surveys: their list in the dashboard, the editor of a draft, one sent survey's page with
// each of its tabs and the filters on its results, the answers to one of its questions (with those filters), and the
// page on the site where a member fills it in. readSurveyFilters reads those filters back from an address.
// Why: the menu, "Inhoud › Enquêtes", a con's "Enquête" tab, Start and the site link to the same places, so each address
// is built once; the filters live in the address, so going back from the answers to one question, or loading the page
// again, keeps them.
// Use: buildSurveyEditorUrl(survey.id), buildSurveyPageUrl(survey.id), buildSurveyPageUrl(survey.id, 'vragen'),
// buildSurveyPageUrl(survey.id, 'resultaten', filters), buildSurveyAnswersUrl(survey.id, question.key, filters),
// buildSiteUrl(buildSurveyFillUrl(survey.id)) for the link to share.

import type { SurveyCondition } from '@/modules/surveys/lib/surveyPages';

// "Inhoud › Enquêtes": every survey.
export const SURVEYS_URL = '/dashboard/inhoud/enquetes/';

// The three tabs of a sent survey, as &deel= in its address says them; "resultaten" is the page without one.
export type SurveyResultsPart = 'resultaten' | 'vragen' | 'wie';

// The address of a draft's editor, over the whole screen. One static page reads ?id=, as below.
export const buildSurveyEditorUrl = (surveyId: number): string => `${SURVEYS_URL}bewerken/?id=${surveyId}`;

// Filters in an address: each one &filter=<question key>:<operator>:<answers>, such as &filter=at-stand:is:0, as
// readSurveyFilters reads them back.
const writeSurveyFilters = (filters: SurveyCondition[]): string => filters
	.map((filter) => `&filter=${encodeURIComponent(filter.questionKey)}:${filter.operator}:${filter.values.join(',')}`)
	.join('');

// The address of a sent survey's page in the dashboard, or of one of its tabs. One static page reads ?id=, &deel= and
// &filter=, because the site is a static export and the surveys are made after it is built. With filters, its results
// count only the responses that gave those answers.
export const SURVEY_PAGE_URL = '/dashboard/inhoud/enquetes/enquete/';
export const buildSurveyPageUrl = (surveyId: number, part: SurveyResultsPart = 'resultaten', filters: SurveyCondition[] = []): string => {
	const url = `${SURVEY_PAGE_URL}?id=${surveyId}`;
	const partUrl = part === 'resultaten' ? url : `${url}&deel=${part}`;

	return `${partUrl}${writeSurveyFilters(filters)}`;
};

// The address of every answer to one open question of a survey, by the question's key. With filters, the page counts
// and shows only the responses that gave those answers, as the results did where "Alle 64" was pressed.
export const SURVEY_ANSWERS_URL = '/dashboard/inhoud/enquetes/enquete/antwoorden/';
export const buildSurveyAnswersUrl = (surveyId: number, questionKey: string, filters: SurveyCondition[] = []): string => (
	`${SURVEY_ANSWERS_URL}?id=${surveyId}&vraag=${encodeURIComponent(questionKey)}${writeSurveyFilters(filters)}`
);

// The address on the site where a member fills the survey in; the database writes the same one into the notification
// that send_survey() sends.
export const buildSurveyFillUrl = (surveyId: number): string => `/enquete/?id=${surveyId}`;
