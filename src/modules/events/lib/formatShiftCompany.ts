// What: who stands with the viewer in a shift of theirs, as a list and as a sentence: "Met Name, Other en Friend. Om
// 12:00 komen Person en Guest erbij."
// Why: the shift that comes and the shift that is over both name the same people.
// Use: const company = findShiftCompany(edition, shift); const text = formatShiftCompany(company, shift, false);

import { formatDate } from '@/lib/formatDates';
import { formatList } from '@/lib/formatList';
import { getFirstName } from '@/lib/getFirstName';
import type { ConEditionStaff, LoadedConEdition } from '@/modules/events/data/conEdition';
import type { OwnShift } from '@/modules/events/lib/calculateRoster';

// Someone who stands in the viewer's shift, and when they first join it.
type ShiftCompany = { person: ConEditionStaff; joinsAt: Date };

// The staff who stand in the viewer's shift besides them.
export const findShiftCompany = (edition: LoadedConEdition, shift: OwnShift): ShiftCompany[] => {
	const company: ShiftCompany[] = [];

	for (const block of shift.day.blocks) {
		if (block.startsAt < shift.startsAt || block.endsAt > shift.endsAt) {
			continue;
		}

		for (const staffId of block.staffIds) {
			const person = edition.staff.find((item) => item.id === staffId);

			if (person && !person.isMe && !company.some((item) => item.person.id === staffId)) {
				company.push({
					person,
					joinsAt: block.startsAt,
				});
			}
		}
	}

	return company;
};

// Once the shift is over everyone is named at once. Undefined when the viewer stands alone.
export const formatShiftCompany = (company: ShiftCompany[], shift: OwnShift, isOver: boolean): string | undefined => {
	const firstNames = (people: ShiftCompany[]) => formatList(people.map((item) => getFirstName(item.person.name)));

	if (company.length === 0) {
		return undefined;
	}

	if (isOver) {
		return `Met ${firstNames(company)}`;
	}

	const fromStart = company.filter((item) => item.joinsAt.getTime() === shift.startsAt.getTime());
	const later = company.filter((item) => item.joinsAt.getTime() !== shift.startsAt.getTime());
	const sentences = fromStart.length > 0 ? [`Met ${firstNames(fromStart)}.`] : [];
	const joinTimes = [...new Set(later.map((item) => item.joinsAt.getTime()))];

	for (const joinTime of joinTimes) {
		const joining = later.filter((item) => item.joinsAt.getTime() === joinTime);

		sentences.push(`Om ${formatDate(new Date(joinTime), 'time')} ${joining.length === 1 ? 'komt' : 'komen'} ${firstNames(joining)} erbij.`);
	}

	return sentences.join(' ');
};
