// What: until when the staff of a con chooses its blocks or passes on when it can, in words: "tot vrijdag 25 december om
// 12:00", or "tot de con begint" without a deadline.
// Why: the notice for the staff, "Mijn blokken" and the strip above the roster all say it, each in its own sentence.
// Use: `Aanpassen kan ${formatSignupDeadline(settings)}.`

import type { ConEditionSettings } from '@/data/events/conEdition';
import { formatDate } from '@/lib/formatDates';

export const formatSignupDeadline = ({ signup_closes_at: closesAt }: ConEditionSettings): string => (
	closesAt ? `tot ${formatDate(closesAt, 'weekdayDayTime')}` : 'tot de con begint'
);
