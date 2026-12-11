// What: the kinds of link between two members ("Ruzie", "Zelfde persoon" …), each with the word "Leden" shows for it.
// Why: a dossier's links and history, the dialog that adds a link, and the log all name a kind, and must name it the
// same way.
// Use: LINK_KIND_LABELS[link.kind] → "Zelfde persoon"

import type { Enums } from '@/types/database.types';

export type LinkKind = Enums<'link_kind'>;

// The word for each kind, in the order the dialog that adds a link offers them.
export const LINK_KIND_LABELS: Record<LinkKind, string> = {
	fight: 'Ruzie',
	drove_away: 'Joeg iemand weg',
	same_person: 'Zelfde persoon',
	other: 'Anders',
};
