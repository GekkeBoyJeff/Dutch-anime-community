// What: what the event team of a con still has to arrange, as the rows of a to-do list: each request "Ik kan toch
// niet", each gap in the roster with how many people are short, and what is not packed yet.
// Why: "Start" on a con day ("Te regelen vandaag") and a con's "Overzicht" ("Te regelen") show the same list, so it is
// worded and counted the same way in both.
// Use: const tasks = findConTasks(convention, isPhone);

import type { LoadedConvention } from '@/data/events/convention';
import { buildPackingUrl, buildRosterUrl } from '@/lib/events/buildEventUrls';
import { countShortBy, findRosterGaps } from '@/lib/events/calculateRoster';
import { countDaysAgo, formatDate, formatTimeSpan, formatWeekday } from '@/lib/formatDates';
import type { IconName } from '@/materials/basics/Icon/Icon';

// One thing the event team should arrange, as a row of the list.
export type ConTask = {
	key: string;
	title: string;
	sub: string;
	icon: IconName;
	// The colour of the square behind the icon: a request purple, a gap red, the packing plain.
	tone: 'purple' | 'red' | 'plain';
	url: string;
	// How many it is about, in a badge: people asking or short. Left out when the row names its one thing.
	count?: number;
};

// When someone asked to get out of the roster: "vandaag", "gisteren" or "op 18 november".
const formatAskedWhen = (createdAt: string): string => {
	const days = countDaysAgo(createdAt);

	if (days === 0) {
		return 'vandaag';
	}

	if (days === 1) {
		return 'gisteren';
	}

	return `op ${formatDate(createdAt, 'day')}`;
};

// The requests, then the gaps, then the packing. On a phone a request leaves out when it was asked, so the row stays
// short.
export const findConTasks = (convention: LoadedConvention, isPhone: boolean): ConTask[] => {
	const eventId = convention.loaded.event.id;
	const tasks: ConTask[] = [];

	for (const request of convention.withdrawals) {
		const person = convention.staff.find((item) => item.id === request.staff_id);
		const startsAt = new Date(request.starts_at);
		const timeSpan = formatTimeSpan(startsAt, new Date(request.ends_at));

		tasks.push({
			key: `request-${request.id}`,
			title: `${person?.name ?? 'Iemand'} kan ${formatDate(startsAt, 'weekday')} toch niet`,
			sub: isPhone ? timeSpan : `${timeSpan} · gevraagd ${formatAskedWhen(request.created_at)}`,
			icon: 'rotate',
			tone: 'purple',
			url: buildRosterUrl(eventId),
			count: 1,
		});
	}

	for (const block of findRosterGaps(convention)) {
		const day = convention.days.find((item) => item.id === block.dayId);
		const shortBy = countShortBy(block, convention.settings);

		tasks.push({
			key: `gap-${block.id}`,
			title: 'Gat in het rooster',
			sub: `${day ? formatWeekday(day) : ''} ${formatTimeSpan(block.startsAt, block.endsAt)} · ${shortBy} tekort`,
			icon: 'users',
			tone: 'red',
			url: buildRosterUrl(eventId),
			count: shortBy,
		});
	}

	const unpacked = convention.packing.filter((item) => !item.is_packed);

	if (unpacked.length === 1) {
		tasks.push({
			key: 'packing',
			title: 'Meenemen',
			sub: `${unpacked[0]?.name} nog niet ingepakt`,
			icon: 'list',
			tone: 'plain',
			url: buildPackingUrl(eventId),
		});
	}

	if (unpacked.length > 1) {
		tasks.push({
			key: 'packing',
			title: 'Meenemen',
			sub: `${unpacked.length} dingen nog niet ingepakt`,
			icon: 'list',
			tone: 'plain',
			url: buildPackingUrl(eventId),
			count: unpacked.length,
		});
	}

	return tasks;
};
