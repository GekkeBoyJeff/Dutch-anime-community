// A claim in words: where it stands, its account number in short, the line on a claim of your own, and whether its
// receipt is a picture or a PDF.

import type { TagTone } from '@/materials/basics/Tag/Tag';
import type { Enums } from '@/types/database.types';

export type ClaimStatus = Enums<'expense_claim_status'>;

// The steps of a claim, each with its Dutch word and the colour of its tag. Geld, Jij and Start show where a claim
// stands the same way.
//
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

// An account number with only its country and last four digits showing ("NL·· ·· 4821"), or "Niet opgegeven" without
// one. Enough of it to recognise whose account a claim is paid to, without showing all of it on a screen someone looks
// over your shoulder at.
export const formatClaimAccount = (iban: string | null): string => (iban ? `${iban.slice(0, 2)}·· ·· ${iban.slice(-4)}` : 'Niet opgegeven');

// The line on a claim of your own in Geld: nobody decides on their own claim.
export const OWN_CLAIM_HINT = 'Dit is je eigen declaratie. Iemand anders van Geld keurt hem goed of af.';

// Whether a stored receipt is a picture, not a PDF. A picture is shown on screen and in the printed claims; a PDF is
// opened on its own.
export const isPicture = (path: string): boolean => !path.toLowerCase().endsWith('.pdf');
