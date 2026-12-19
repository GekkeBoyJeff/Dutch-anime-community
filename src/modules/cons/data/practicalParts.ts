// "Praktisch" of a convention: its parts (the way in, parking, set-up, the con's rules), each with its lines, the same
// for every edition. Cons reads every part and with edit access changes them; the event team and the staff of the
// convention's editions read only the parts marked "Staff ziet dit" (RLS). The parts load with the convention
// (conventions.ts), its address too; both are saved here at once. Each edition under Evenementen shows them in its own
// tab "Praktisch", loaded here with the edition's documents for the staff and who to ask about the con.

import { queryOptions } from '@tanstack/react-query';

import type { Person } from '@/data/loadPeople';
import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import type { Fact } from '@/materials/components/FactList/FactList';
import type { PracticalDraft } from '@/modules/cons/components/ConventionPracticalEditor/ConventionPracticalEditor';
import type { PracticalDraftPart } from '@/modules/cons/components/ConventionPracticalEditor/PracticalPartFields';
import { loadConsPeople } from '@/modules/cons/data/consPeople';
import type { ConventionDocument } from '@/modules/cons/data/documents';
import { loadConventionDocuments } from '@/modules/cons/data/documents';
import type { Enums, Json } from '@/types/database.types';

// One part of Praktisch as it is stored: its title with its icon, whether the staff reads it, its lines, and when and
// by whom it was changed last.
export type LoadedPracticalPart = {
	id: number;
	title: string;
	icon: Enums<'practical_part_icon'>;
	isForStaff: boolean;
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

// The parts of a convention's Praktisch in their order, for its tab "Praktisch"; to whoever has no Cons, RLS gives only
// the parts for the staff.
export const loadPracticalParts = async (conventionId: number): Promise<LoadedPracticalPart[]> => {
	const { data } = await getSupabase()
		.from('convention_practical_parts')
		.select('id, title, icon, is_for_staff, facts, updated_at, updated_by')
		.eq('convention_id', conventionId)
		.order('position')
		.order('id')
		.throwOnError();

	return data.map((part) => ({
		id: part.id,
		title: part.title,
		icon: part.icon,
		isForStaff: part.is_for_staff,
		facts: toFacts(part.facts),
		updatedAt: part.updated_at,
		updatedById: part.updated_by ?? undefined,
	}));
};

// The last change of the parts of Praktisch someone reads, for "bijgewerkt door … op …".
export type PracticalChange = {
	at: string;
	// The member who made it. Defaults to none: a member who is gone.
	memberId?: number;
	// Their name. Defaults to none: a member who is gone.
	person?: Person;
};

// Praktisch of one edition under Evenementen, as its tab shows it.
export type LoadedEditionPractical = {
	// The convention the edition is of: "Dutch Comic Con".
	conventionName: string;
	// Who at DAC keeps the contact with the con, for "Vragen over de con". Defaults to none: nobody, or a member who is
	// gone.
	contact?: Person;
	// The parts this member reads, in their order: without Cons only those for the staff.
	parts: LoadedPracticalPart[];
	// The newest change among those parts. Defaults to none: no parts.
	lastChange?: PracticalChange;
	// The edition's documents marked for the staff, newest first.
	documents: ConventionDocument[];
};

// The part changed last of these, or none when there are none.
export const findLastChanged = (parts: LoadedPracticalPart[]): LoadedPracticalPart | undefined => {
	let last: LoadedPracticalPart | undefined;

	for (const part of parts) {
		if (!last || new Date(part.updatedAt).getTime() > new Date(last.updatedAt).getTime()) {
			last = part;
		}
	}

	return last;
};

// That part's change with the name of who made it, from the names cons_people() gave; none for a convention without
// parts.
export const toPracticalChange = (part: LoadedPracticalPart | undefined, people: Map<number, Person>): PracticalChange | undefined => part && {
	at: part.updatedAt,
	memberId: part.updatedById,
	person: part.updatedById === undefined ? undefined : people.get(part.updatedById),
};

const loadEditionPractical = async (conventionId: number, eventId: number): Promise<LoadedEditionPractical> => {
	const [{ data: convention }, parts, documents] = await Promise.all([
		getSupabase().from('conventions').select('name, contact_member_id').eq('id', conventionId).single().throwOnError(),
		loadPracticalParts(conventionId),
		loadConventionDocuments([eventId]),
	]);
	const lastChanged = findLastChanged(parts);
	const people = await loadConsPeople([convention.contact_member_id, lastChanged?.updatedById ?? null]);

	return {
		conventionName: convention.name,
		contact: convention.contact_member_id === null ? undefined : people.get(convention.contact_member_id),
		parts,
		lastChange: toPracticalChange(lastChanged, people),
		documents: documents.filter((document) => document.isForStaff),
	};
};

// The tab "Praktisch" of an edition of this convention under Evenementen: the convention's name and who keeps the
// contact, its parts this member reads (RLS: without Cons those for the staff), when and by whom they were changed last,
// and the edition's documents for the staff. The names come through cons_people(), which gives the staff and the event
// team these two. Under the convention's key, so a save in Cons loads it again.
export const editionPracticalQuery = (conventionId: number, eventId: number) => queryOptions({
	queryKey: ['cons', conventionId, 'edition', eventId],
	queryFn: () => loadEditionPractical(conventionId, eventId),
});

// The convention and what was typed in "Aanpassen" on its Praktisch.
type ConventionPracticalChange = {
	conventionId: number;
	draft: PracticalDraft;
};

// A part as set_convention_practical() takes it: trimmed, and without the lines that were added but left empty.
const toPartJson = (part: PracticalDraftPart) => ({
	id: part.id,
	title: part.title.trim(),
	icon: part.icon,
	is_for_staff: part.isForStaff,
	facts: part.facts
		.map((fact) => ({
			label: fact.label.trim(),
			value: fact.value.trim(),
		}))
		.filter((fact) => fact.label || fact.value),
});

// "Opslaan" on Praktisch: the address and every part at once, through set_convention_practical(), which removes the
// parts that were taken out, adds the new ones, and writes only the parts that changed, so the others keep who changed
// them last.
export const useSaveConventionPractical = () => useSave({
	save: ({ conventionId, draft }: ConventionPracticalChange) => getSupabase()
		.rpc('set_convention_practical', {
			target_convention: conventionId,
			convention_address: draft.address,
			parts: draft.parts.map(toPartJson),
		})
		.throwOnError(),
	success: 'Praktisch is opgeslagen.',
	failure: 'Opslaan lukte niet. Probeer het opnieuw.',
	refresh: [['cons']],
});
