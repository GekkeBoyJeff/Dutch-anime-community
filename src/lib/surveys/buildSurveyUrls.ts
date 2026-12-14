// What: the addresses of the surveys: their list in the dashboard, the editor of a draft, one sent survey's page with
// each of its tabs, the answers to one of its questions, and the page on the site where a member fills it in.
// Why: the menu, "Inhoud › Enquêtes", a con's "Enquête" tab, Start and the site link to the same places, so each address
// is built once.
// Use: buildSurveyEditorUrl(survey.id), buildSurveyPageUrl(survey.id), buildSurveyPageUrl(survey.id, 'vragen'),
// buildSurveyAnswersUrl(survey.id, question.key), buildSiteUrl(buildSurveyFillUrl(survey.id)) for the link to share.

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

// The address of every answer to one open question of a survey, by the question's key.
export const buildSurveyAnswersUrl = (surveyId: number, questionKey: string): string => (
	`${SURVEYS_URL}enquete/antwoorden/?id=${surveyId}&vraag=${encodeURIComponent(questionKey)}`
);

// The address on the site where a member fills the survey in; the database writes the same one into the notification
// that send_survey() sends.
export const buildSurveyFillUrl = (surveyId: number): string => `/enquete/?id=${surveyId}`;
