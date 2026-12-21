// What: who goes to an event in one sentence: the first two who show their name, then the rest counted ("Noor, Daan en
// 22 anderen gaan"). Without a name to show, only the number.
// Why: an event's page on the site says it under its sign-up.
// Use: formatGoingSentence(whoGoes)

import { formatList } from '@/lib/formatList';
import { formatPeople } from '@/lib/formatPeople';
import type { WhoGoes } from '@/modules/events/data/whoGoes';

export const formatGoingSentence = (live: WhoGoes): string => {
	const names = live.faces.slice(0, 2).map((face) => face.name);
	const others = live.going - names.length;

	if (names.length === 0) {
		return `${formatPeople(live.going)} ${live.going === 1 ? 'gaat' : 'gaan'}`;
	}

	if (others === 0) {
		return `${formatList(names)} ${names.length === 1 ? 'gaat' : 'gaan'}`;
	}

	return `${formatList([...names, `${others} ${others === 1 ? 'ander' : 'anderen'}`])} gaan`;
};
