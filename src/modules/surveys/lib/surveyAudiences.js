// What: the name of each group a survey's push can go to (surveys.audience): "Alle leden", "Wie op de con was" and so on.
// Why: "Enquête versturen" offers the groups by these names, and a sent survey's page says by the same name who got it.
// Use: SURVEY_AUDIENCE_LABELS[survey.audience]

import type { Enums } from '@/types/database.types';

export const SURVEY_AUDIENCE_LABELS: Record<Enums<'survey_audience'>, string> = {
	everyone: 'Alle leden',
	meetup_visitors: 'Wie naar een meetup kwam',
	staff: 'De staff',
	scanned: 'Wie op de con was',
	con_staff: 'De staff',
};
