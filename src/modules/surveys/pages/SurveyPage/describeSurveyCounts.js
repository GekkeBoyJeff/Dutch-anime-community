// What: the two numbers a sent survey's results open with, in words: how many answered (of how many got it, or of all
// who answered while the results are narrowed) and how many answered every question they were shown.
// Why: the tiles on top of "Resultaten" and the cover of the survey's pdf say the same two things the same way.
// Use: describeSurveyCounts(survey, numbers, filteredText).map((count) => <NumberTile {...count} />);
// SURVEY_COUNT_LABELS for their names alone.

import { calculatePercent, formatPercent, formatShare } from '@/lib/calculatePercent';
import { formatCount } from '@/lib/formatCount';
import type { SurveyNumbers } from '@/modules/surveys/data/surveyResults';
import type { Tables } from '@/types/database.types';

// The names of the two numbers, in the order they show.
export const SURVEY_COUNT_LABELS = {
	responses: 'Antwoorden',
	complete: 'Helemaal ingevuld',
};

// One of the two numbers: its name, the number with how it is written, and the line under it.
type SurveyCount = {
	label: string;
	value: number;
	format: (value: number) => string;
	context?: string;
};

// "214", "van 1.240 die hem kregen · 17%" (nothing when nobody counted who got it), or while the numbers are narrowed
// "van 214 · alleen wie Nee zei op vraag 4"; then "92%", "197 van 214".
export const describeSurveyCounts = (survey: Tables<'surveys'>, numbers: SurveyNumbers, filteredText?: string): SurveyCount[] => {
	const { responses, complete, audience_count: audienceCount } = numbers;
	const gotItText = audienceCount === null ? undefined : `van ${formatCount(audienceCount)} die hem kregen · ${formatShare(responses, audienceCount)}`;

	return [
		{
			label: SURVEY_COUNT_LABELS.responses,
			value: responses,
			format: formatCount,
			context: filteredText ? `van ${formatCount(survey.response_count)} · ${filteredText}` : gotItText,
		},
		{
			label: SURVEY_COUNT_LABELS.complete,
			value: calculatePercent(complete, responses),
			format: formatPercent,
			context: `${formatCount(complete)} van ${formatCount(responses)}`,
		},
	];
};
