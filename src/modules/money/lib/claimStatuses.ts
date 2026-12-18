// What: the steps of a claim, each with its Dutch word and the colour of its tag.
// Why: Geld, Jij and Start show where a claim stands the same way.
// Use: CLAIM_STATUSES[claim.status].label

import type { TagTone } from '@/materials/basics/Tag/Tag';
import type { Enums } from '@/types/database.types';

export type ClaimStatus = Enums<'expense_claim_status'>;

// The steps of a claim as a tag: open and approved wait (yellow), paid is done (green), rejected is red.
export const CLAIM_STATUSES: Record<ClaimStatus, { label: string; tone: TagTone }> = {
	open: {
		label: 'Open',
		tone: 'yellow',
	},
	approved: {
		label: 'Te betalen',
		tone: 'yellow',
	},
	rejected: {
		label: 'Afgekeurd',
		tone: 'red',
	},
	paid: {
		label: 'Uitbetaald',
		tone: 'good',
	},
};
