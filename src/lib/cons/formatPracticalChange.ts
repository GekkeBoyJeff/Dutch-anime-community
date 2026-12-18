// What: who changed a convention's Praktisch last and when, in words: "bijgewerkt door Fleur op 4 dec", "bijgewerkt door
// jou op 4 dec" for the viewer, or "bijgewerkt op 4 dec" for a member who is gone.
// Why: "Praktisch" in Cons and the same tab of an edition under Evenementen both say it, in the same words.
// Use: formatPracticalChange(practical.lastChange, own.id)

import type { PracticalChange } from '@/data/cons/practicalParts';
import { formatShortDay } from '@/lib/formatDates';
import { getFirstName } from '@/lib/members/getFirstName';

export const formatPracticalChange = (change: PracticalChange, ownMemberId: number): string => {
	const day = formatShortDay(change.at);

	if (change.memberId === ownMemberId) {
		return `bijgewerkt door jou op ${day}`;
	}

	if (change.person) {
		return `bijgewerkt door ${getFirstName(change.person.name)} op ${day}`;
	}

	return `bijgewerkt op ${day}`;
};
