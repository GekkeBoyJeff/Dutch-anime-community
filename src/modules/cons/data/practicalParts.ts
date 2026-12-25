// "Informatie" of a convention: its parts (the way in, parking, set-up, the con's rules), each with its lines, the same
// for every edition. Cons reads every part and with edit access changes them; the event team and the staff of the
// convention's editions read them all too (RLS). The parts load with the convention (conventions.ts), its address too;
// both are saved here at once. Each edition under Evenementen shows them in its own tab "Informatie", loaded here with
// the edition's documents for the staff and who to ask about the con.

import { queryOptions } from '@tanstack/react-query';

import type { Person } from '@/data/loadPeople';
import { getSupabase } from '@/data/supabase';
import { SAVE_FAILURE, useSave } from '@/data/useSave';
import { loadConsPeople } from '@/modules/cons/data/consPeople';
import type { ConventionDocument } from '@/modules/cons/data/documents';
import { loadConventionDocuments } from '@/modules/cons/data/documents';
import { mergeEditionParts } from '@/modules/cons/lib/mergeEditionParts';
import type { Enums, Json } from '@/types/database.types';
import type { Fact } from '@/types/shapeNames';

// Where the con is, for the row "Waar".
export type PracticalPlace = {
	// The place, in bold: "Jaarbeurs Utrecht".
	name: string;
	// The address under it, with "Route" to it: "Jaarbeursplein 6, Utrecht". Defaults to none, and no route.
	address?: string;
};

// "Informatie" of a convention or of one of its editions while its form (ConventionPracticalEditor) changes it: the
// address and the parts in their order. useSaveConventionPractical saves a convention's, useSaveEditionPractical
// an edition's parts.
export type PracticalDraft = {
	// The address under the place in the row "Waar": "Jaarbeursplein 6, Utrecht"; empty for none.
	address: string;
	// The parts, in their order.
	parts: PracticalDraftPart[];
};

// One part of "Informatie", such as "Parkeren en ov", while a form changes it: of the convention, or of an edition,
// whose parts mergeEditionParts makes from the convention's and the edition's own.
export type PracticalDraftPart = {
	// Tells the parts apart, so the red of a part without a title moves along with it.
	key: string;
	// Its row. Defaults to none: a part added here.
	id?: number;
	// "Parkeren en ov".
	title: string;
	// The icon before its title: "car" for "Parkeren en ov".
	icon: Enums<'practical_part_icon'>;
	// Its lines: "Auto" with "P1 Jaarbeurs; parkeerkaart nodig".
	facts: Fact[];
	// In an edition's form: the part of the convention this row stands for, as the convention has it, which "Terug naar
	// die van de con" puts back. Defaults to none: a part of the convention's own form, or one of the edition's own.
	conventionPart?: LoadedPracticalPart;
	// For a part of the convention in an edition: hidden there ("Tonen" off). Defaults to false.
	isHidden?: boolean;
	// For a part of the convention in an edition: changed for the edition only. Defaults to false: it reads as the
	// convention has it.
	isChanged?: boolean;
};

// One row of what an edition holds of its own: a part of the convention hidden or changed, or a part of its own.
export type EditionPart = {
	// Its row.
	id: number;
	// The part of the convention it stands for. Defaults to none: a part of the edition's own.
	conventionPartId?: number;
	// Whether that part of the convention is hidden for the edition.
	isHidden: boolean;
	// The name, icon and lines it shows instead. Defaults to none: a hidden part.
	title?: string;
	icon?: Enums<'practical_part_icon'>;
	facts?: Fact[];
};

// One part of Informatie as it is stored: its title with its icon, its lines, and when and by whom it was changed last.
export type LoadedPracticalPart = {
	id: number;
	// Its id as text, to tell it apart in a list.
	key: string;
	title: string;
	icon: Enums<'practical_part_icon'>;
	facts: Fact[];
	updatedAt: string;
	// The member who changed it last. Defaults to none: a member who is gone.
	updatedById?: number;
};

// The lines of a part from the jsonb column, each a label with what it says; an entry without both as text is left out.
const toFacts = (json: Json): Fact[] => {
	if (!Array.isArray(json)) {
		return [];
	}

	const facts: Fact[] = [];

	for (const entry of json) {
		if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
			continue;
		}

		const { label, value } = entry;

		if (typeof label === 'string' && typeof value === 'string') {
			facts.push({
				label,
				value,
			});
		}
	}

	return facts;
};

// The parts of a convention's Informatie in their order, for its tab "Informatie".
export const loadPracticalParts = async (conventionId: number): Promise<LoadedPracticalPart[]> => {
	const { data } = await getSupabase()
		.from('convention_practical_parts')
		.select('id, title, icon, facts, updated_at, updated_by')
		.eq('convention_id', conventionId)
		.order('position')
		.order('id')
		.throwOnError();

	return data.map((part) => ({
		id: part.id,
		key: String(part.id),
		title: part.title,
		icon: part.icon,
		facts: toFacts(part.facts),
		updatedAt: part.updated_at,
		updatedById: part.updated_by ?? undefined,
	}));
};

// The last change of the parts of Informatie, for "bijgewerkt door … op …".
export type PracticalChange = {
	at: string;
	// The member who made it. Defaults to none: a member who is gone.
	memberId?: number;
	// Their name. Defaults to none: a member who is gone.
	person?: Person;
};

// Informatie of one edition under Evenementen, as its tab shows it.
export type LoadedEditionPractical = {
	// The convention the edition is of: "Dutch Comic Con".
	conventionName: string;
	// Where the con is, for the row "Waar": its place and address.
	place: PracticalPlace;
	// Who at DAC keeps the contact with the con, for "Vragen over de con". Defaults to none: nobody, or a member who is
	// gone.
	contact?: Person;
	// The convention's parts as the edition has them (hidden, changed or as they are), then the edition's own: the tab
	// shows those not hidden, its form starts from all of them.
	parts: PracticalDraftPart[];
	// The newest change among the convention's parts and the edition's. Defaults to none: no parts.
	lastChange?: PracticalChange;
	// The edition's documents marked for the staff, newest first.
	documents: ConventionDocument[];
};

// A change of a part: when, and by whom.
type PartChange = {
	updatedAt: string;
	// The member who made it. Defaults to none: a member who is gone.
	updatedById?: number;
};

// The part changed last of these, or none when there are none.
export const findLastChanged = (parts: PartChange[]): PartChange | undefined => {
	let last: PartChange | undefined;

	for (const part of parts) {
		if (!last || new Date(part.updatedAt).getTime() > new Date(last.updatedAt).getTime()) {
			last = part;
		}
	}

	return last;
};

// That part's change with the name of who made it, from the names cons_people() gave; none for a convention without
// parts.
export const toPracticalChange = (part: PartChange | undefined, people: Map<number, Person>): PracticalChange | undefined => part && {
	at: part.updatedAt,
	memberId: part.updatedById,
	person: part.updatedById === undefined ? undefined : people.get(part.updatedById),
};

const loadEditionPractical = async (conventionId: number, eventId: number): Promise<LoadedEditionPractical> => {
	const [{ data: convention }, parts, { data: editionRows }, documents] = await Promise.all([
		getSupabase().from('conventions').select('name, place, address, contact_member_id').eq('id', conventionId).single().throwOnError(),
		loadPracticalParts(conventionId),
		getSupabase()
			.from('edition_practical_parts')
			.select('id, convention_part_id, is_hidden, title, icon, facts, updated_at, updated_by')
			.eq('event_id', eventId)
			.order('position')
			.throwOnError(),
		loadConventionDocuments([eventId]),
	]);
	const editionParts: EditionPart[] = editionRows.map((row) => ({
		id: row.id,
		conventionPartId: row.convention_part_id ?? undefined,
		isHidden: row.is_hidden,
		title: row.title ?? undefined,
		icon: row.icon ?? undefined,
		facts: row.facts === null ? undefined : toFacts(row.facts),
	}));
	const editionChanges: PartChange[] = editionRows.map((row) => ({
		updatedAt: row.updated_at,
		updatedById: row.updated_by ?? undefined,
	}));
	const lastChanged = findLastChanged([...parts, ...editionChanges]);
	const people = await loadConsPeople([convention.contact_member_id, lastChanged?.updatedById ?? null]);

	return {
		conventionName: convention.name,
		place: {
			name: convention.place,
			address: convention.address ?? undefined,
		},
		contact: convention.contact_member_id === null ? undefined : people.get(convention.contact_member_id),
		parts: mergeEditionParts(parts, editionParts),
		lastChange: toPracticalChange(lastChanged, people),
		documents: documents.filter((document) => document.isForStaff),
	};
};

// The tab "Informatie" of an edition of this convention under Evenementen: the convention's name and who keeps the
// contact, its parts, when and by whom they were changed last, and the edition's documents for the staff. The names
// come through cons_people(), which gives the staff and the event team these two. Under the convention's key, so a save
// in Cons loads it again.
export const editionPracticalQuery = (conventionId: number, eventId: number) => queryOptions({
	queryKey: ['cons', conventionId, 'edition', eventId],
	queryFn: () => loadEditionPractical(conventionId, eventId),
});

// A part as set_convention_practical() takes it: trimmed, and without the lines that were added but left empty.
const toPartJson = (part: PracticalDraftPart) => ({
	id: part.id,
	title: part.title.trim(),
	icon: part.icon,
	facts: part.facts
		.map((fact) => ({
			label: fact.label.trim(),
			value: fact.value.trim(),
		}))
		.filter((fact) => fact.label || fact.value),
});

// "Opslaan" on Informatie: the address and every part at once, through set_convention_practical(), which removes the
// parts that were taken out, adds the new ones, and writes only the parts that changed, so the others keep who changed
// them last.
export const useSaveConventionPractical = () => useSave({
	save: ({ conventionId, draft }: { conventionId: number; draft: PracticalDraft }) => getSupabase()
		.rpc('set_convention_practical', {
			target_convention: conventionId,
			convention_address: draft.address,
			parts: draft.parts.map(toPartJson),
		})
		.throwOnError(),
	success: 'De informatie is opgeslagen.',
	failure: SAVE_FAILURE,
	refresh: [['cons']],
});

// What an edition holds of its own, as set_edition_practical() takes it: for a part of the convention, whether it is
// hidden or what it shows instead; untouched parts of the convention are left out; then the edition's own parts.
const toEditionPartJson = (part: PracticalDraftPart) => {
	if (part.conventionPart && part.isHidden) {
		return {
			convention_part_id: part.conventionPart.id,
			is_hidden: true,
		};
	}

	if (part.conventionPart && !part.isChanged) {
		return undefined;
	}

	const { title, icon, facts } = toPartJson(part);

	return {
		convention_part_id: part.conventionPart?.id,
		title,
		icon,
		facts,
	};
};

// "Opslaan" on an edition's Informatie: what differs from the convention, all at once, through set_edition_practical().
export const useSaveEditionPractical = () => useSave({
	save: ({ eventId, parts }: { eventId: number; parts: PracticalDraftPart[] }) => getSupabase()
		.rpc('set_edition_practical', {
			target_event: eventId,
			parts: parts.map(toEditionPartJson).filter((part) => part !== undefined),
		})
		.throwOnError(),
	success: 'De informatie van deze editie is opgeslagen.',
	failure: SAVE_FAILURE,
	refresh: [['cons']],
});
