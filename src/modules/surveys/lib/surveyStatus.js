// What: where a survey stands ("Concept", "Loopt", "Gesloten"), and whether it takes answers now.
// Why: Inhoud › Enquêtes, an event's survey in Evenementen and the survey page itself (/enquete/) say it the same way. The
// database decides for real (private.is_survey_open refuses answers to a closed survey); this only words it for the
// screen.
// Use: const tag = getSurveyStatusTag(survey); if (isSurveyOpen(survey)) { … }

import { parseDutchDateTime } from '@/lib/formatDates';

// The last moment answers come in: the end of 23:59 on the closing day, in Dutch time.
export const getClosingMoment = (closesOn) => new Date(parseDutchDateTime(`${closesOn}T23:59`).getTime() + 59 * 1000);

// Whether the survey takes answers now: sent, not closed by hand, and its closing day not over.
// survey: The two columns of a survey that say where it stands.
export const isSurveyOpen = (survey) => survey.status === 'open'
	&& Date.now() < getClosingMoment(survey.closes_on).getTime();

// The tag beside a survey: "Concept", "Loopt" or "Gesloten" (by hand or because the closing day is over).
export const getSurveyStatusTag = (survey) => {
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
