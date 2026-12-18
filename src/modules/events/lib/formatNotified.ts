// What: who on a con's staff hears something by themselves and who does not, in words: "Name en Other krijgen een
// melding.", and for whoever has no account "Friend heeft geen account: laat het zelf weten."
// Why: planning people in, sending the roster and who takes what home all end in the same two sentences, under the
// button and in the toast.
// Use: const hint = formatNotified(chosen) || 'Alles blijft op de stand.';

import { formatList } from '@/lib/formatList';
import { getFirstName } from '@/lib/getFirstName';
import type { ConEditionStaff } from '@/modules/events/data/conEdition';

const listFirstNames = (people: ConEditionStaff[]): string => formatList(people.map((person) => getFirstName(person.name)));

// Who gets a notification of what the viewer does: whoever has an account, but the viewer themselves.
export const findNotified = (people: ConEditionStaff[]): ConEditionStaff[] => people.filter((person) => person.memberId !== undefined && !person.isMe);

// Whom the event team has to tell itself. Empty when everyone has an account.
export const formatToTell = (people: ConEditionStaff[]): string => {
	const toTell = people.filter((person) => person.memberId === undefined);

	if (toTell.length === 0) {
		return '';
	}

	return `${listFirstNames(toTell)} ${toTell.length === 1 ? 'heeft' : 'hebben'} geen account: laat het zelf weten.`;
};

// Who hears it, then whom to tell. Empty for nobody.
export const formatNotified = (people: ConEditionStaff[]): string => {
	const notified = findNotified(people);
	const notifiedText = notified.length === 0 ? '' : `${listFirstNames(notified)} ${notified.length === 1 ? 'krijgt' : 'krijgen'} een melding.`;

	return [notifiedText, formatToTell(people)].filter(Boolean).join(' ');
};
