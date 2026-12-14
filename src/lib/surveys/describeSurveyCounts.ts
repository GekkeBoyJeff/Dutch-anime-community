// What: the two numbers a sent survey's results open with, in words: how many answered (of how many got it, or of all
// who answered while the results are narrowed) and how many answered every question they were shown.
// Why: the tiles on top of "Resultaten" and the cover of the survey's pdf say the same two things the same way.
// Use: describeSurveyCounts(survey, numbers, filteredText).map((count) => <NumberTile {...count} />);
// SURVEY_COUNT_LABELS for their names alone.

import type { SurveyNumbers } from '@/data/surveys/surveys';
import { calculatePercent } from '@/lib/calculatePercent';
import type { Tables } from '@/types/database.types';

// The names of the two numbers, in the order they show.
export const SURVEY_COUNT_LABELS = {
	responses: 'Antwoorden',
	complete: 'Helemaal ingevuld',
};

// One of the two numbers: its name, the number, and the line under it.
export type SurveyCount = {
	label: string;
	value: string;
	context?: string;
};

// A count with a dot per thousand: "1.204".
const NUMBER_FORMAT = new Intl.NumberFormat('nl-NL');

// "214", "van 1.240 die hem kregen · 17%" (nothing when nobody counted who got it), or while the numbers are narrowed
// "van 214 · alleen wie Nee zei op vraag 4"; then "92%", "197 van 214".
export const describeSurveyCounts = (survey: Tables<'surveys'>, numbers: SurveyNumbers, filteredText?: string): SurveyCount[] => {
	const { responses, complete, audience_count: audienceCount } = numbers;
	const gotItText = audienceCount === null ? undefined : `van ${NUMBER_FORMAT.format(audienceCount)} die hem kregen · ${calculatePercent(responses, audienceCount)}`;

	return [
		{
			label: SURVEY_COUNT_LABELS.responses,
			value: NUMBER_FORMAT.format(responses),
			context: filteredText ? `van ${NUMBER_FORMAT.format(survey.response_count)} · ${filteredText}` : gotItText,
		},
		{
			label: SURVEY_COUNT_LABELS.complete,
			value: calculatePercent(complete, responses),
			context: `${NUMBER_FORMAT.format(complete)} van ${NUMBER_FORMAT.format(responses)}`,
		},
	];
};
