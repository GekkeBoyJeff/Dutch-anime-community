// What: the filters on a survey's results, read from the address of its page or of the answers to one question.
// Why: the filters live in the address (buildSurveyPageUrl, buildSurveyAnswersUrl), and the page, the answers and what is
// loaded ahead must read them the same way. One written another way (typed by hand) is left out, so the database only
// ever gets conditions in the shape it checks.
// Use: const filters = readSurveyFilters(searchParams);

import { SURVEY_CONDITION_OPERATORS } from '@/modules/surveys/lib/surveyPages';
import type { SurveyCondition } from '@/modules/surveys/lib/surveyPages';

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
