// What: a day of a con as a title: "Zaterdag 21 nov".
// Why: the programme, the dialog of one part and the staff name the same day the same way.
// Use: formatDayTitle(day)

import { formatDateTitle } from '@/lib/formatDates';
import type { ConEditionDay } from '@/modules/events/data/conEdition';

export const formatDayTitle = (day: ConEditionDay): string => formatDateTitle(day.date, 'weekdayShortDay');
