// What: whether the viewer stood at the stand today and every one of their shifts today is over.
// Why: on a con day ConDay picks its version by it (what goes home instead of the roster), and the page its title
// ("Goed gedaan"), so both decide it the same way.
// Use: isOwnDayDone(convention, today, new Date())

import type { ConventionDay, LoadedConvention } from '@/data/events/convention';
import { buildStaffDay } from '@/lib/events/calculateRoster';

export const isOwnDayDone = (convention: LoadedConvention, today: ConventionDay, now: Date): boolean => {
	if (convention.ownStaffId === undefined) {
		return false;
	}

	const lastStretch = buildStaffDay(convention, convention.ownStaffId, today).stretches.at(-1);

	return lastStretch !== undefined && lastStretch.endsAt <= now;
};
