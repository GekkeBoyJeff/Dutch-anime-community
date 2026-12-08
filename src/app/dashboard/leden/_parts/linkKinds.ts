// The kinds of link between two members, as the database stores them, and the word "Leden" shows for each: on a
// dossier's links and history, in the dialog that adds a link, and in the log.

import type { Database } from '@/types/database.types';

export type LinkKind = Database['public']['Enums']['link_kind'];

export const LINK_KIND_LABELS: Record<LinkKind, string> = {
	fight: 'Ruzie',
	drove_away: 'Joeg iemand weg',
	same_person: 'Zelfde persoon',
	other: 'Anders',
};
