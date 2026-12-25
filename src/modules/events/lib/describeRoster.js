// A con's roster in words: a number of blocks, when a request is for, until when the staff chooses, who hears what is
// done and whom to tell, and whom the staff turns to.

import { formatDate, formatTimeSpan } from '@/lib/formatDates';
import { formatList } from '@/lib/formatList';
import { getFirstName } from '@/lib/getFirstName';

// A number of roster blocks in words ("1 blok", "4 blokken"). A con's roster and Start's con day say it the same way.
export const formatBlockCount = (count) => (count === 1 ? '1 blok' : `${count} blokken`);

// When the blocks are that someone asked to get out of: "zondag 14:00 – 16:00". The notice above the roster and the
// panel of "Mijn blokken" name the same request, side by side.
export const formatRequestTime = (request) => {
	const startsAt = new Date(request.starts_at);

	return `${formatDate(startsAt, 'weekday')} ${formatTimeSpan(startsAt, new Date(request.ends_at))}`;
};

// Until when the staff of a con chooses its blocks or passes on when it can, in words: "tot vrijdag 25 december om
// 12:00", or "tot de con begint" without a deadline. The notice for the staff, "Mijn blokken" and the strip above the
// roster all say it, each in its own sentence.
export const formatSignUpDeadline = ({ signup_closes_at: closesAt }) => (
	closesAt ? `tot ${formatDate(closesAt, 'weekdayDayTime')}` : 'tot de con begint'
);

const listFirstNames = (people) => formatList(people.map((person) => getFirstName(person.name)));

// Who gets a notification of what the viewer does: whoever has an account, but the viewer themselves.
const findNotified = (people) => people.filter((person) => person.memberId !== undefined && !person.isMe);

// Whom the event team has to tell itself. Empty when everyone has an account.
export const formatToTell = (people) => {
	const toTell = people.filter((person) => person.memberId === undefined);

	if (toTell.length === 0) {
		return '';
	}

	return `${listFirstNames(toTell)} ${toTell.length === 1 ? 'heeft' : 'hebben'} geen account: laat het zelf weten.`;
};

// Who on a con's staff hears something by themselves and who does not, in words: "Name en Other krijgen een melding.",
// and for whoever has no account "Friend heeft geen account: laat het zelf weten." Planning people in, sending the
// roster and who takes what home all end in the same two sentences, under the button and in the toast.
// Who hears it, then whom to tell. Empty for nobody.
export const formatNotified = (people) => {
	const notified = findNotified(people);
	const notifiedText = notified.length === 0 ? '' : `${listFirstNames(notified)} ${notified.length === 1 ? 'krijgt' : 'krijgen'} een melding.`;

	return [notifiedText, formatToTell(people)].filter(Boolean).join(' ');
};

// The first name of who someone on a con's staff turns to about the roster: the con's maker when they are on its staff,
// else "het event-team". "Mijn blokken" and Start on a con day name the same person, in the notice, in a dialog and in
// a toast.
export const findContactName = (edition) => {
	const contact = edition.staff.find((person) => person.memberId === edition.loaded.event.created_by);

	return contact ? getFirstName(contact.name) : 'het event-team';
};
