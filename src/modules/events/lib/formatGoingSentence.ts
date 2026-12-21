// What: who goes, or went, to an event in one sentence: the first two who show their name, then the rest counted
// ("Noor, Daan en 22 anderen gaan"). Without a name to show, only the number ("16 mensen waren er").
// Why: the sign-up of a coming event and the page of one that took place say it the same way, each in its own tense.
// Use: formatGoingSentence(whoGoes, { one: 'gaat', many: 'gaan' })

import { formatList } from '@/lib/formatList';
import { formatPeople } from '@/lib/formatPeople';
import type { WhoGoes } from '@/modules/events/data/whoGoes';

// The verb after one person and after more: 'gaat' and 'gaan', or 'was er' and 'waren er'.
export type GoingVerbs = {
	one: string;
	many: string;
};

export const formatGoingSentence = (whoGoes: WhoGoes, verbs: GoingVerbs): string => {
	const names = whoGoes.faces.slice(0, 2).map((face) => face.name);
	const others = whoGoes.going - names.length;

	if (names.length === 0) {
		return `${formatPeople(whoGoes.going)} ${whoGoes.going === 1 ? verbs.one : verbs.many}`;
	}

	if (others === 0) {
		return `${formatList(names)} ${names.length === 1 ? verbs.one : verbs.many}`;
	}

	return `${formatList([...names, `${others} ${others === 1 ? 'ander' : 'anderen'}`])} ${verbs.many}`;
};
