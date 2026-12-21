// The cons Anime Pictionary's settings offer for the stamp on a round, out of the list of every event. Which events come
// back is decided by RLS on events.

import { queryOptions } from '@tanstack/react-query';

import { MILLISECONDS_PER_DAY } from '@/lib/durations';
import { formatDate } from '@/lib/formatDates';
import { eventChoicesQuery } from '@/modules/events/data/eventChoices';
import type { PictionaryEvent } from '@/modules/pictionary/components/PictionarySettingsDialog/PictionarySettingsDialog';

// The cons that are not over, soonest first, from the list of every event (eventChoicesQuery), as the settings show
// them. `select` is written inside the query, so it runs again on every render of the game and "now" stays now while
// the game is open all day at a con.
export const pictionaryEventsQuery = () => queryOptions({
	...eventChoicesQuery(),
	select: (rows): PictionaryEvent[] => {
		const now = new Date();
		const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
		const endOfToday = new Date(startOfToday.getTime() + MILLISECONDS_PER_DAY);
		const upcoming = rows.filter((event) => event.kind === 'con' && new Date(event.ends_at ?? event.starts_at) >= now);
		const soonestFirst = upcoming.toSorted((first, second) => new Date(first.starts_at).getTime() - new Date(second.starts_at).getTime());

		return soonestFirst.map((event) => {
			const startsAt = new Date(event.starts_at);
			const endsAt = event.ends_at ? new Date(event.ends_at) : startsAt;

			return {
				id: event.id,
				name: event.name,
				label: `${event.name} · ${formatDate(startsAt, 'shortWeekdayShortDay')}`,
				isToday: startsAt < endOfToday && endsAt >= startOfToday,
			};
		});
	},
});
