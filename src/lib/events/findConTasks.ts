// What: what the event team of a con still has to arrange, as the rows of a to-do list: each request "Ik kan toch
// niet", each gap in the roster with how many people are short, and what is not packed yet.
// Why: "Start" on a con day ("Te regelen vandaag") and a con's "Overzicht" ("Te regelen") show the same list, so it is
// worded and counted the same way in both.
// Use: const tasks = findConTasks(convention, isPhone);

import type { LoadedConvention } from '@/data/events/convention';
import { buildEventPageUrl, buildPackingUrl } from '@/lib/events/buildEventUrls';
import { countShortBy, findRosterGaps } from '@/lib/events/calculateRoster';
import { countDaysAgo, formatDate, formatTimeSpan, formatWeekday } from '@/lib/formatDates';
import type { ConTask } from '@/materials/dashboard/events/ConTaskList/ConTaskList';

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
			url: buildEventPageUrl(eventId, 'rooster'),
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
			url: buildEventPageUrl(eventId, 'rooster'),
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
