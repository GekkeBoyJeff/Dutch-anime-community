// What: where a survey stands ("Concept", "Loopt", "Gesloten"), and whether it takes answers now.
// Why: Inhoud › Enquêtes, an event's survey in Evenementen and the survey page itself (/enquete/) say it the same way. The
// database decides for real (private.is_survey_open refuses answers to a closed survey); this only words it for the
// screen.
// Use: const tag = getSurveyStatusTag(survey); if (isSurveyOpen(survey)) { … }

import { parseDutchDateTime } from '@/lib/formatDates';
import type { TagTone } from '@/materials/basics/Tag/Tag';
import type { Database } from '@/types/database.types';

// The two columns of a survey that say where it stands.
type SurveyTimes = {
	status: Database['public']['Enums']['survey_status'];
	closes_on: string;
};

// The last moment answers come in: the end of 23:59 on the closing day, in Dutch time.
export const getClosingMoment = (closesOn: string): Date => new Date(parseDutchDateTime(`${closesOn}T23:59`).getTime() + 59 * 1000);

// Whether the survey takes answers now: sent, not closed by hand, and its closing day not over.
export const isSurveyOpen = (survey: SurveyTimes): boolean => survey.status === 'open'
	&& Date.now() < getClosingMoment(survey.closes_on).getTime();

// The tag beside a survey: "Concept", "Loopt" or "Gesloten" (by hand or because the closing day is over).
export const getSurveyStatusTag = (survey: SurveyTimes): { value: string; tone: TagTone } => {
	if (survey.status === 'draft') {
		return {
			value: 'Concept',
			tone: 'default',
		};
	}

	if (isSurveyOpen(survey)) {
		return {
			value: 'Loopt',
			tone: 'good',
		};
	}

	return {
		value: 'Gesloten',
		tone: 'expired',
	};
};
