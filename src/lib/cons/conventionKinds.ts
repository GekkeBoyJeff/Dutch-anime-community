// What: each kind of convention as the dashboard writes it: its Dutch name, the line that says what DAC does there, and
// the colour of its tag.
// Why: the list of Cons (its tag and its filter), a convention's header and the dialog that makes or changes one all
// name the kind; one list keeps the words and the colours the same everywhere.
// Use: CONVENTION_KINDS[convention.kind].label → "Verkoop".

import type { TagTone } from '@/materials/basics/Tag/Tag';
import type { Enums } from '@/types/database.types';

// One kind of convention as the dashboard shows it.
type ConventionKind = {
	// Its name: "Verkoop".
	label: string;
	// What DAC does at a con of this kind, under its name in the dialog: "Focus op de stand".
	description: string;
	// The colour of its tag in the list and the header.
	tone: TagTone;
};

export const CONVENTION_KINDS: Record<Enums<'convention_kind'>, ConventionKind> = {
	sales: {
		label: 'Verkoop',
		description: 'Focus op de stand',
		tone: 'butter',
	},
	events: {
		label: 'Events',
		description: 'Geen stand, events in zalen',
		tone: 'purple',
	},
	cosplay: {
		label: 'Cosplay',
		description: 'Een plek om af te spreken, de fotobooth',
		tone: 'default',
	},
};
