// What: what the event team of a con still has to arrange, or to know, as the rows of a to-do list: each request "Ik
// kan toch niet", whoever is later than their shift starts and is not there yet, each gap in the roster with how many people are short, and what is not packed yet.
// Why: "Start" on a con day ("Te regelen vandaag") and a con's "Overzicht" ("Te regelen") show the same list, so it is
// worded and counted the same way in both.
// Use: const tasks = findConTasks(edition, isPhone);

import { buildCountTag } from '@/lib/buildCountTag';
import { countDaysAgo, formatDate, formatDateTitle, formatTimeSpan } from '@/lib/formatDates';
import { buildEventPageUrl, buildPackingUrl } from '@/lib/urls/buildEventUrls';
import type { KeyedListItem } from '@/materials/components/ListItem/ListItem';
import type { LoadedConEdition } from '@/modules/events/data/conEdition';
import { buildStaffDay, countShortBy, findOpenAsk, findRosterGaps } from '@/modules/events/lib/calculateRoster';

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

// The requests, then who is later, then the gaps, then the packing. On a phone a request leaves out when it was asked, so the row stays
// short.
export const findConTasks = (edition: LoadedConEdition, isPhone: boolean): KeyedListItem[] => {
	const eventId = edition.loaded.event.id;
	const tasks: KeyedListItem[] = [];

	for (const request of edition.withdrawals) {
		const person = edition.staff.find((item) => item.id === request.staff_id);
		const startsAt = new Date(request.starts_at);
		const timeSpan = formatTimeSpan(startsAt, new Date(request.ends_at));

		tasks.push({
			key: `request-${request.id}`,
			title: `${person?.name ?? 'Iemand'} kan ${formatDate(startsAt, 'weekday')} toch niet`,
			sub: isPhone ? timeSpan : `${timeSpan} · gevraagd ${formatAskedWhen(request.created_at)}`,
			url: buildEventPageUrl(eventId, 'rooster'),
			tag: buildCountTag(1),
		});
	}

	for (const late of edition.lateArrivals.filter((item) => item.arrivesAt > new Date())) {
		const person = edition.staff.find((item) => item.id === late.staffId);
		const shifts = edition.days.flatMap((day) => buildStaffDay(edition, late.staffId, day).stretches);
		const shift = shifts.find((item) => item.startsAt.getTime() === late.shiftStartsAt.getTime());

		tasks.push({
			key: `late-${late.staffId}-${late.shiftStartsAt.getTime()}`,
			title: `${person?.name ?? 'Iemand'} is later`,
			sub: [
				shift && formatTimeSpan(shift.startsAt, shift.endsAt),
				`rond ${formatDate(late.arrivesAt, 'time')}`,
				`gemeld om ${formatDate(late.saidAt, 'time')}`,
			].filter(Boolean).join(' · '),
			url: buildEventPageUrl(eventId, 'rooster'),
		});
	}

	for (const block of findRosterGaps(edition)) {
		const day = edition.days.find((item) => item.id === block.dayId);
		const shortBy = countShortBy(block, edition.settings);

		tasks.push({
			key: `gap-${block.id}`,
			title: 'Gat in het rooster',
			sub: [
				`${day ? formatDateTitle(day.date, 'weekday') : ''} ${formatTimeSpan(block.startsAt, block.endsAt)}`,
				`${shortBy} tekort`,
				findOpenAsk(edition, block) && 'gevraagd, wacht op ja',
			].filter(Boolean).join(' · '),
			url: buildEventPageUrl(eventId, 'rooster'),
			tag: buildCountTag(shortBy),
		});
	}

	const unpacked = edition.packing.filter((item) => !item.is_packed);

	if (unpacked.length === 1) {
		tasks.push({
			key: 'packing',
			title: 'Meenemen',
			sub: `${unpacked[0]?.name} nog niet ingepakt`,
			url: buildPackingUrl(eventId),
		});
	}

	if (unpacked.length > 1) {
		tasks.push({
			key: 'packing',
			title: 'Meenemen',
			sub: `${unpacked.length} dingen nog niet ingepakt`,
			url: buildPackingUrl(eventId),
			tag: buildCountTag(unpacked.length),
		});
	}

	return tasks;
};
