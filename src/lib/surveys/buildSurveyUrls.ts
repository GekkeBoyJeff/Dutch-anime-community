// What: the addresses of a survey: its page in the dashboard, the answers to one of its questions, and the page on the
// site where a member fills it in.
// Why: "Inhoud › Enquêtes", a con's "Enquête" tab, Start and the site link to the same places, so each address is built
// once.
// Use: buildSurveyPageUrl(survey.id), buildSurveyAnswersUrl(survey.id, question.id),
// buildSiteUrl(buildSurveyFillUrl(survey.id)) for the link to share.

// The address of a survey's page in the dashboard; its tabs add &deel=. One static page reads ?id=, because the site is
// a static export and the surveys are made after it is built.
export const buildSurveyPageUrl = (surveyId: number): string => `/dashboard/inhoud/enquetes/enquete/?id=${surveyId}`;

// The address of every answer to one open question of a survey.
export const buildSurveyAnswersUrl = (surveyId: number, questionId: number): string => (
	`/dashboard/inhoud/enquetes/enquete/antwoorden/?id=${surveyId}&vraag=${questionId}`
);

// The address on the site where a member fills the survey in; the database writes the same one into the notification
// that send_survey() sends.
export const buildSurveyFillUrl = (surveyId: number): string => `/enquete/?id=${surveyId}`;
