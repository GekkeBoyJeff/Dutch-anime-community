// What: the notice above a con's roster for someone on its staff: what they asked and what the event team answered, the
// block the team put them in, their blocks once they are dealt out, until when they choose or pass on when they can, or
// that the roster is fixed.
// Why: "Mijn blokken" and the tab "Rooster" show the same notice, and only one at a time: what is about the member
// themselves comes before what holds for everyone.
// Use: <RosterNotice {...buildRosterNotice(edition, contactName)} />

import type { ConEditionWithdrawal, LoadedConEdition } from '@/data/events/conEdition';
import { buildStaffDay } from '@/lib/events/calculateRoster';
import { formatSignupDeadline } from '@/lib/events/formatSignupDeadline';
import { formatDate, formatTimeSpan, formatWeekday } from '@/lib/formatDates';
import { formatList } from '@/lib/formatList';
import type { RosterNoticeProps } from '@/materials/dashboard/events/RosterNotice/RosterNotice';

const HOURS_FORMAT = new Intl.NumberFormat('nl-NL');

const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

// "zondag 14:00 – 16:00" for a request.
const formatRequestTime = (request: ConEditionWithdrawal): string => {
	const startsAt = new Date(request.starts_at);

	return `${formatDate(startsAt, 'weekday')} ${formatTimeSpan(startsAt, new Date(request.ends_at))}`;
};

// The viewer's own stretches still to come, over every day: "zaterdag 10:00 – 14:00". `blockIds` keeps only those blocks.
const listOwnStretches = (edition: LoadedConEdition, blockIds?: Set<number>): string[] => edition.days.flatMap((day) => {
	const blocks = day.blocks.filter((block) => !block.hasStarted && (!blockIds || blockIds.has(block.id)));
	const { stretches } = buildStaffDay(edition, edition.ownStaffId ?? -1, {
		...day,
		blocks,
	});

	return stretches.map((stretch) => `${formatWeekday(day).toLowerCase()} ${formatTimeSpan(stretch.startsAt, stretch.endsAt)}`);
});

// What the event team answered: yes, and they are out of the block, or no, with its own line.
const buildAnswerNotice = (answer: ConEditionWithdrawal, contactName: string): RosterNoticeProps => {
	if (answer.status === 'removed') {
		return {
			icon: 'check',
			title: `${capitalize(contactName)} zei ja`,
			text: `Je staat ${formatRequestTime(answer)} niet meer op de stand.${answer.answer ? ` “${answer.answer}”` : ''}`,
			tone: 'good',
		};
	}

	return {
		icon: 'chat',
		title: `${capitalize(contactName)} heeft je nodig`,
		text: `${answer.answer ? `“${answer.answer}” ` : ''}Je staat ${formatRequestTime(answer)} nog op de stand.`,
		tone: 'attention',
	};
};

// While the event team fills the roster: until when the member passes on when they can, and that they did.
const buildPassingNotice = (edition: LoadedConEdition, contactName: string): RosterNoticeProps => {
	const { settings, phase, passedNotes, ownStaffId } = edition;
	const hasPassed = ownStaffId !== undefined && passedNotes.has(ownStaffId);

	if (hasPassed) {
		return {
			icon: 'check',
			title: 'Doorgegeven',
			text: `${capitalize(contactName)} deelt in. Je hoort het als je blokken er zijn.`,
			tone: 'good',
		};
	}

	if (phase === 'dealing') {
		return {
			icon: 'clock',
			title: `${capitalize(contactName)} deelt het rooster in`,
			text: 'Doorgeven kan niet meer. Je hoort het als je blokken er zijn.',
		};
	}

	return {
		icon: 'clock',
		title: `${capitalize(contactName)} deelt het rooster in`,
		text: `Geef ${formatSignupDeadline(settings)} door wanneer je kunt. Je hoort het als je blokken er zijn.`,
		tone: 'open',
	};
};

export const buildRosterNotice = (edition: LoadedConEdition, contactName: string): RosterNoticeProps => {
	const { settings, phase, withdrawals, ownAnswers, ownPlannedBlockIds, ownStaffId } = edition;
	const ownRequest = withdrawals.find((request) => request.staff_id === ownStaffId);
	const answer = ownAnswers[0];

	if (phase === 'passing' || phase === 'dealing') {
		return buildPassingNotice(edition, contactName);
	}

	if (ownRequest) {
		return {
			icon: 'clock',
			title: `Je vroeg eruit voor ${formatRequestTime(ownRequest)}`,
			text: `${capitalize(contactName)} beslist. Tot dan sta je erop; je krijgt een melding.`,
			tone: 'open',
		};
	}

	if (answer) {
		return buildAnswerNotice(answer, contactName);
	}

	if (ownPlannedBlockIds.size > 0) {
		return {
			icon: 'check',
			title: `${capitalize(contactName)} zette je erbij`,
			text: `${capitalize(formatList(listOwnStretches(edition, ownPlannedBlockIds)))}. Kun je toch niet? ${phase === 'open' ? `Wijzigen kan ${formatSignupDeadline(settings)}.` : 'Dat vraag je hier.'}`,
			tone: 'good',
		};
	}

	if (phase === 'open') {
		return {
			icon: 'clock',
			title: `Inschrijven kan ${formatSignupDeadline(settings)}`,
			text: `Kies blokken van ${HOURS_FORMAT.format(settings.block_minutes / 60)} uur. Tot dan wijzig je ze zelf; daarna staat het rooster vast.`,
			tone: 'open',
		};
	}

	const ownStretches = listOwnStretches(edition);

	if (phase === 'fixed' && settings.team_fills_roster && ownStretches.length > 0) {
		return {
			icon: 'check',
			title: 'Je blokken zijn er',
			text: `${capitalize(contactName)} deelde je in: ${formatList(ownStretches)}. Kun je een blok toch niet? Dat vraag je hier.`,
			tone: 'good',
		};
	}

	if (phase === 'on_the_day') {
		return {
			icon: 'lock',
			title: 'Het is con-dag',
			text: `Wat begonnen of geweest is, ligt vast. Kun je iets niet? Dat vraag je ${contactName}.`,
		};
	}

	return {
		icon: 'lock',
		title: 'Het rooster staat vast',
		text: `Een gat vullen kan nog. Eruit? Dat vraag je ${contactName}.`,
	};
};
