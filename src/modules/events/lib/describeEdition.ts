// What: what the steps of a con say about what was filled in so far: the line under each step in the list, every part with
// its facts for the check, what is still missing before it can be published, and what of last time's packing goes along.
// Why: the list beside the steps, the check and the button "Publiceren" all read the same con, and must not disagree.
// Use: const missing = findMissingParts(edition, hasConvention); const parts = buildEditionParts(edition, start);

import { formatDateTitle, formatTimeOfDay, parseDutchDateTime } from '@/lib/formatDates';
import { formatHours } from '@/lib/formatHours';
import { formatList } from '@/lib/formatList';
import { formatPeople } from '@/lib/formatPeople';
import { getFirstName } from '@/lib/getFirstName';
import type { NewEditionStep } from '@/lib/urls/buildEventUrls';
import type { Fact } from '@/materials/components/FactList/FactList';
import { getEditionName } from '@/modules/cons/lib/getEditionName';
import type { ProgrammePartDraft } from '@/modules/events/components/EditionProgrammeStep/EditionProgrammeStep';
import type { ConDraft, EditionDraft, NewEditionStart } from '@/modules/events/data/editionDraft';
import { countBlocksInDay, hasConDayHours } from '@/modules/events/lib/calculateConDay';
import { formatBlockCount } from '@/modules/events/lib/formatBlockCount';
import { formatConDays } from '@/modules/events/lib/formatConDays';
import { getStoredAgeNote } from '@/modules/events/lib/getStoredAgeNote';
import { isSamePerson } from '@/modules/events/lib/isSamePerson';

// The con as it is saved and published, which the steps then change; undefined for a draft and a new edition.
export const getPublishedEvent = ({ saved }: NewEditionStart) => (saved?.event.status === 'published' ? saved.event : undefined);

// "Zaterdag 11 dec" for a day of the con, in the check.
const formatDayName = (day: string): string => formatDateTitle(day, 'weekdayShortDay');

// "Dinsdag 7 december, 23:59" for a moment as the fields give it, such as when signing up closes.
export const formatMoment = (moment: string): string => `${formatDateTitle(parseDutchDateTime(moment), 'weekdayDay')}, ${formatTimeOfDay(moment.slice(11, 16))}`;

const formatRosterWay = ({ isTeamFillingRoster }: ConDraft): string => (isTeamFillingRoster ? 'Jij deelt iedereen in' : 'Iedereen kiest zelf');

// One part of the edition in the check: its title, what was filled in, and its step to change it.
export type EditionPart = {
	// The step that asks for it. Defaults to none: the part has a dialog of its own here.
	step?: NewEditionStep;
	// The dialog that asks for it. Defaults to none: the part is a step.
	dialog?: 'texts' | 'place';
	title: string;
	facts: Fact[];
};

// Something the edition still needs before it can be published: the step or the dialog that asks for it, how the line
// beside "Publiceren" names it ("de dagen") and what its part says in the check.
export type MissingPart = Pick<EditionPart, 'step' | 'dialog'> & {
	name: string;
	text: string;
	// Whether nothing of the step is filled in yet, rather than something in it missing or wrong. Defaults to false.
	isEmpty?: boolean;
};

// What is still missing. With a convention the place and the picture are always there; a one-off con asks for both.
export const findMissingParts = ({ draft, conDraft }: EditionDraft, hasConvention: boolean): MissingPart[] => {
	const missing: MissingPart[] = [];
	const hasRosterNumbers = (conDraft.minPerBlock ?? 0) >= 1 && (conDraft.maxPerBlock ?? 0) >= (conDraft.minPerBlock ?? 0);

	if (!draft.name.trim()) {
		missing.push({
			step: 'naam',
			name: 'de naam',
			text: 'Nog geen naam.',
		});
	}

	if (!draft.place.trim()) {
		missing.push({
			// With a convention the place is the convention's, so "Naam en foto" does not ask for it.
			...(hasConvention ? { dialog: 'place' } : { step: 'naam' }),
			name: 'de plek',
			text: 'Nog geen plek.',
		});
	}

	if (!draft.photo && !hasConvention) {
		missing.push({
			step: 'naam',
			name: 'een foto',
			text: 'Nog geen foto. Een eenmalige con heeft geen logo om te laten zien.',
		});
	}

	if (conDraft.days.length === 0) {
		missing.push({
			step: 'dagen',
			name: 'de dagen',
			text: 'Nog geen dagen. Zonder dagen kan de editie niet in de agenda.',
			isEmpty: true,
		});
	} else if (!conDraft.days.every(hasConDayHours)) {
		missing.push({
			step: 'dagen',
			name: 'de openingstijden',
			text: 'Een dag gaat dicht voordat hij open is.',
		});
	}

	if (!hasRosterNumbers) {
		missing.push({
			step: 'rooster',
			name: 'het aantal per blok',
			text: 'Er passen minder mensen in een blok dan er minimaal nodig zijn.',
		});
	}

	return missing;
};

// The line under a step that is done, in the list of steps.
export const buildStepSub = (step: NewEditionStep, form: EditionDraft, { convention }: NewEditionStart): string | undefined => {
	const { draft, conDraft, programme } = form;

	switch (step) {
		case 'conventie':
			return convention?.name ?? 'Eenmalig, zonder conventie';
		case 'naam':
			return [
				convention ? getEditionName(draft.name.trim(), convention.name, null) : draft.name.trim(),
				draft.photo || !convention ? 'eigen foto' : `de afbeelding van ${convention.shortName}`,
			].filter(Boolean).join(' · ');
		case 'dagen':
			return formatConDays(conDraft.days);
		case 'programma':
			if (programme.length === 0) {
				return 'Overgeslagen';
			}

			return programme.length === 1 ? '1 onderdeel' : `${programme.length} onderdelen`;
		case 'rooster':
			return formatRosterWay(conDraft);
		case 'staff':
			return formatPeople(conDraft.staff.length);
		default:
			return undefined;
	}
};

// What last time's staff brought, of whoever is on the staff again, for a con that goes out for the first time; a published
// one has a packing list of its own.
export const findPackingToCopy = ({ conDraft }: EditionDraft, start: NewEditionStart) => {
	const packing = getPublishedEvent(start) ? [] : start.latest?.packing ?? [];

	return packing.filter((item) => conDraft.staff.some((person) => isSamePerson(person, item.person)));
};

// "Opbouw 9:00 · Meet & greet 13:00" for the programme of one day.
const formatDayProgramme = (programme: ProgrammePartDraft[], dayIndex: number): string => {
	const parts = programme.filter((part) => part.dayIndex === dayIndex);

	return parts.map((part) => `${part.title} ${formatTimeOfDay(part.startsAt)}`).join(' · ') || 'Geen programma';
};

// What the check says about the picture: the convention's, until the con has one of its own. A published con always has.
const formatPicture = ({ draft }: EditionDraft, start: NewEditionStart): string => {
	if (draft.photo?.path && getPublishedEvent(start)) {
		return 'De afbeelding die er nu bij staat';
	}

	return draft.photo || !start.convention ? 'Een eigen foto' : `De afbeelding van ${start.convention.name}`;
};

// Every part of the edition, in the order of the steps, then what has a dialog of its own.
export const buildEditionParts = (form: EditionDraft, start: NewEditionStart): EditionPart[] => {
	const { draft, conDraft, programme } = form;
	const { convention, latest } = start;
	const withoutAccount = conDraft.staff.filter((person) => person.memberId === undefined);
	const packingCount = findPackingToCopy(form, start).length;

	return [
		{
			step: 'naam',
			title: 'Naam en foto',
			facts: [
				{
					label: 'Naam',
					value: draft.name.trim(),
				},
				...(convention
					? []
					: [{
						label: 'Plek',
						value: draft.place.trim(),
					}]),
				{
					label: 'Afbeelding',
					value: formatPicture(form, start),
				},
			],
		},
		{
			step: 'dagen',
			title: 'Dagen',
			facts: conDraft.days.map((day) => ({
				label: formatDayName(day.day),
				value: `${formatTimeOfDay(day.opensAt)} – ${formatTimeOfDay(day.closesAt)} · ${formatBlockCount(countBlocksInDay(day, conDraft.blockMinutes))}`,
			})),
		},
		{
			step: 'programma',
			title: 'Programma',
			facts: programme.length === 0
				? [{
					label: 'Onderdelen',
					value: 'Nog geen. Dat mag ook later.',
				}]
				: conDraft.days.map((day, index) => ({
					label: formatDayName(day.day),
					value: formatDayProgramme(programme, index),
				})),
		},
		{
			step: 'rooster',
			title: 'Rooster',
			facts: [
				{
					label: 'Wie',
					value: formatRosterWay(conDraft),
				},
				{
					label: conDraft.isTeamFillingRoster ? 'Doorgeven tot' : 'Inschrijven tot',
					value: conDraft.signupClosesAt ? formatMoment(conDraft.signupClosesAt) : 'De con begint',
				},
				{
					label: 'Blokken',
					value: `${formatHours(conDraft.blockMinutes)} · ${conDraft.minPerBlock} tot ${conDraft.maxPerBlock} per blok`,
				},
			],
		},
		{
			step: 'staff',
			title: 'Staff',
			facts: [
				{
					label: formatPeople(conDraft.staff.length),
					value: conDraft.staff.length > 0 ? formatList(conDraft.staff.map((person) => getFirstName(person.name))) : 'Nog niemand',
				},
				...(withoutAccount.length > 0
					? [{
						label: 'Zonder account',
						value: `${formatList(withoutAccount.map((person) => getFirstName(person.name)))}: die zet jij in het rooster`,
					}]
					: []),
			],
		},
		{
			dialog: 'texts',
			title: 'Teksten',
			facts: [
				{
					label: 'In het kort',
					value: draft.shortDescription.trim() || 'Nog niet ingevuld',
				},
				{
					label: 'Beschrijving',
					value: draft.description.trim() ? 'Ingevuld' : 'Nog niet ingevuld',
				},
				{
					label: 'Goed om te weten',
					value: [draft.bringAlong.trim(), getStoredAgeNote(draft)].filter(Boolean).join(' · ') || 'Niets bijzonders',
				},
			],
		},
		{
			dialog: 'place',
			title: latest && !getPublishedEvent(start) ? `Van ${latest.name}` : 'Plek, stand en kaartverkoop',
			facts: [
				...(convention
					? [{
						label: 'Plek',
						value: draft.place.trim(),
					}]
					: []),
				{
					label: 'Stand en ingang',
					value: [conDraft.stand, conDraft.staffEntrance].filter(Boolean).join(', ') || 'Nog niet ingevuld',
				},
				...(conDraft.setupAt
					? [{
						label: 'Opbouw',
						value: formatMoment(conDraft.setupAt),
					}]
					: []),
				{
					label: 'Kaartverkoop',
					value: conDraft.isConTicketNeeded ? conDraft.ticketUrl.replace(/^https?:\/\//, '') || 'Nog niet ingevuld' : 'Geen conticket nodig',
				},
				...(packingCount > 0
					? [{
						label: 'Meenemen',
						value: `${packingCount === 1 ? '1 ding' : `${packingCount} dingen`} van wie er weer bij is`,
					}]
					: []),
			],
		},
	];
};
