// "Praktisch" of a convention: its parts (the way in, parking, set-up, the con's rules), each with its lines, the same
// for every edition. Cons reads every part and with edit access changes them; the event team and the staff of the
// convention's editions read only the parts marked "Staff ziet dit" (RLS). The parts load with the convention
// (conventions.ts), its address too; both are saved here at once.

import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import type { Fact } from '@/materials/components/FactList/FactList';
import type { PracticalDraft, PracticalDraftPart } from '@/materials/dashboard/cons/ConventionPracticalEditor/ConventionPracticalEditor';
import type { Json } from '@/types/database.types';

// One part of Praktisch as it is stored: its title, whether the staff reads it, and its lines.
export type LoadedPracticalPart = {
	id: number;
	title: string;
	isForStaff: boolean;
	facts: Fact[];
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
		.select('id, title, is_for_staff, facts')
		.eq('convention_id', conventionId)
		.order('position')
		.order('id')
		.throwOnError();

	return data.map((part) => ({
		id: part.id,
		title: part.title,
		isForStaff: part.is_for_staff,
		facts: toFacts(part.facts),
	}));
};

// The convention and what was typed in "Aanpassen" on its Praktisch.
type ConventionPracticalChange = {
	conventionId: number;
	draft: PracticalDraft;
};

// A part as set_convention_practical() takes it: trimmed, and without the lines that were added but left empty.
const toPartJson = (part: PracticalDraftPart) => ({
	id: part.id,
	title: part.title.trim(),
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
