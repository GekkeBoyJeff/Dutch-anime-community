// What: a survey's answers as the rows of a csv, one per response: how it was filled in, the name it carries and the
// answer to each question in words (the choice, "Iets anders" included, the ticked choices, the score or what was
// written).
// Why: "Exporteren" on a survey's results downloads every answer, and the page of one open question what it shows with
// the answer that opened each; both write the same columns and every answer the same way.
// Use: downloadCsv(buildSurveyCsv(questions, responses), `${makeAddressPart(survey.title)}.csv`);
// formatSurveyAnswer(question, answers[question.key])

import { describeFillMode } from '@/modules/surveys/lib/fillModes';
import { getSurveyQuestionTitle, listSurveyAnswers } from '@/modules/surveys/lib/surveyPages';
import type { SurveyAnswer, SurveyAnswers, SurveyAsked } from '@/modules/surveys/lib/surveyPages';
import type { Enums } from '@/types/database.types';

// One response as a row of the csv takes it.
export type SurveyCsvResponse = {
	mode: Enums<'survey_fill_mode'>;
	// The name it was given with; null when anonymous, and always for read access.
	name: string | null;
	// Its answers by question key; a question it did not answer has none.
	answers: SurveyAnswers;
};

// One answer as the text of a cell: an open answer as written, a choice or a score by its words from
// listSurveyAnswers() (so "Iets anders" and a score up to 10 too), the ticked choices in their order joined by commas;
// empty when the question was not answered.
export const formatSurveyAnswer = (asked: SurveyAsked, answer: SurveyAnswer | undefined): string => {
	if (answer === undefined) {
		return '';
	}

	if (typeof answer === 'string') {
		return answer;
	}

	const places = Array.isArray(answer) ? answer : [answer];
	const givenAnswers = listSurveyAnswers(asked).filter((option) => places.includes(option.place));

	return givenAnswers.map((option) => option.word).join(', ');
};

// The rows: a head with "Ingevuld", "Naam" and each question's title, then a row per response.
export const buildSurveyCsv = (questions: SurveyAsked[], responses: SurveyCsvResponse[]): string[][] => [
	['Ingevuld', 'Naam', ...questions.map(getSurveyQuestionTitle)],
	...responses.map((response) => [
		describeFillMode(response.mode),
		response.name ?? '',
		...questions.map((asked) => formatSurveyAnswer(asked, response.answers[asked.key])),
	]),
];
