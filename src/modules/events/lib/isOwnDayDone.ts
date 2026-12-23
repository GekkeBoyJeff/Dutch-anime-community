// What: whether the viewer stood at the stand today and every one of their shifts today is over.
// Why: on a con day ConDay picks its version by it (what goes home instead of the roster), and the page its title
// ("Goed gedaan"), so both decide it the same way.
// Use: isOwnDayDone(edition, today, new Date())

import type { ConEditionDay, LoadedConEdition } from '@/modules/events/data/conEdition';
import { buildStaffDay } from '@/modules/events/lib/calculateRoster';

export const isOwnDayDone = (edition: LoadedConEdition, today: ConEditionDay, now: Date): boolean => {
	if (edition.ownStaffId === undefined) {
		return false;
	}

	const lastStretch = buildStaffDay(edition, edition.ownStaffId, today).stretches.at(-1);

	return lastStretch !== undefined && lastStretch.endsAt <= now;
};
