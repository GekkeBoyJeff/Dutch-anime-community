// What: when the blocks are that someone asked to get out of: "zondag 14:00 – 16:00".
// Why: the notice above the roster and the panel of "Mijn blokken" name the same request, side by side.
// Use: formatRequestTime(request)

import { formatDate, formatTimeSpan } from '@/lib/formatDates';
import type { ConEditionWithdrawal } from '@/modules/events/data/conEdition';

export const formatRequestTime = (request: ConEditionWithdrawal): string => {
	const startsAt = new Date(request.starts_at);

	return `${formatDate(startsAt, 'weekday')} ${formatTimeSpan(startsAt, new Date(request.ends_at))}`;
};
