// The costs that "Geld › Kosten", one event's costs in Geld and an event's "Kosten" tab all change through the same
// panel (CostDrawer), which saves them itself. The database decides who may (RLS on costs and on the receipts
// bucket): Geld, and the event team for an event's costs. Only Geld opens a cost it can remove. An invoice in costs/
// that no cost points at any more goes from the bucket; a claim's receipt stays. A cost counts in Geld and on its
// event's "Kosten" and "Na afloop", so every save loads everything under 'money' and 'events' again.
// A cost as the database gives it (CostRow, with the claim it came from) becomes a row of MoneyList through toCostRow,
// and the costs with the claims still on their way through toCostAndClaimRows.

import { getSupabase } from '@/data/supabase';
import { removeReceipt, uploadReceipt } from '@/data/uploadImage';
import { useSave } from '@/data/useSave';
import { getFirstName } from '@/lib/getFirstName';
import { buildClaimUrl } from '@/lib/urls/buildMoneyUrls';
import { toClaimRow } from '@/modules/money/data/claims';
import type { ClaimSummary, MoneyListRow } from '@/modules/money/data/claims';
import type { MoneyEvent } from '@/modules/money/data/moneyEvents';
import type { PeopleNames } from '@/modules/money/data/moneyPeople';
import { COST_CATEGORIES, getEventName } from '@/modules/money/lib/describeCost';
import type { Database, Enums, Tables } from '@/types/database.types';
import type { CategoryColor } from '@/types/shapeNames';

// The columns of a cost that the cost panel fills in.
type CostFields = {
	event_id: number | null;
	description: string;
	category: CostCategory | null;
	amount_cents: number;
	spent_on: string;
	paid_with: Database['public']['Enums']['cost_paid_with'] | null;
	// The invoice the cost has now. A new file in the save takes its place.
	receipt_path: string | null;
};

// A cost the panel saves (useSaveCost): the id of the one to change, or none for a new one, its fields, and a new
// invoice.
type CostSave = {
	id?: number;
	fields: CostFields;
	// A new invoice, uploaded first. Defaults to none: the cost keeps the invoice it has.
	file?: File;
	// Where a new cost goes, for the toast: the name of its event, or "Algemeen".
	groupName?: string;
};

// The category of a cost, as the database keeps it (the enum cost_category); COST_CATEGORIES (describeCost.js)
// gives its word and colour.
export type CostCategory = Enums<'cost_category'>;

// A cost with, for a paid claim, who claimed it.
export type CostRow = Tables<'costs'> & {
	expense_claims: { member_id: number | null } | null;
};

// The columns to select for a CostRow: the cost, and the member of the paid claim it came from.
export const COST_COLUMNS = '*, expense_claims (member_id)';

// One cost as a row of the list. The line under it says the event (on Kosten) and who paid: the DAC account, cash, or
// the member whose claim it was.
export const toCostRow = (
	cost: CostRow,
	events: Map<number, MoneyEvent>,
	people: PeopleNames,
	isEventShown: boolean,
	onSelect?: () => void,
): MoneyListRow => {
	const claimantId = cost.expense_claims?.member_id ?? null;
	const claimant = claimantId === null ? undefined : people.get(claimantId);
	const parts: string[] = [];

	if (isEventShown) {
		parts.push(getEventName(cost.event_id, events));
	}

	if (cost.paid_with) {
		parts.push(cost.paid_with === 'cash' ? 'Contant' : 'DAC-rekening');
	}

	if (claimant) {
		parts.push(getFirstName(claimant.name));
	}

	return {
		key: `cost-${cost.id}`,
		date: new Date(cost.spent_on),
		title: cost.description,
		sub: parts.join(' · '),
		note: cost.expense_claim_id === null
			? undefined
			: {
				text: 'declaratie betaald',
				tone: 'good',
			},
		// A paid claim has no category until the treasurer gives it one; the form does not ask the member for it.
		category: cost.category
			? {
				value: COST_CATEGORIES[cost.category].label,
				color: COST_CATEGORIES[cost.category].color as CategoryColor,
			}
			: {
				value: 'Declaratie',
				color: 'light-grey',
			},
		amountCents: cost.amount_cents,
		// A paid claim opens its own page as a link; only a cost DAC paid itself opens with onSelect, to change it.
		url: cost.expense_claim_id === null ? undefined : buildClaimUrl(cost.expense_claim_id),
		onSelect: cost.expense_claim_id === null ? onSelect : undefined,
	};
};

// The costs and the claims still on their way as the rows of one list, newest first; on the same day the costs come
// first. A row of a cost DAC paid itself calls onSelectCost with its cost.
export const toCostAndClaimRows = (
	costs: CostRow[],
	claims: ClaimSummary[],
	events: Map<number, MoneyEvent>,
	people: PeopleNames,
	isEventShown: boolean,
	onSelectCost: (cost: CostRow) => void,
): MoneyListRow[] => {
	const costRows = costs.map((cost) => toCostRow(cost, events, people, isEventShown, () => onSelectCost(cost)));
	const claimRows = claims.map((claim) => toClaimRow(claim, events, people, isEventShown));

	return [...costRows, ...claimRows].toSorted((first, second) => second.date.getTime() - first.date.getTime());
};

// Adds a cost (without an id) or changes the cost with this id. A new invoice is uploaded first, into the costs/ folder
// of the receipts bucket. When the row is not saved, that new invoice goes again; once the row points at it, the
// invoice the cost had before goes.
const saveCost = async ({ id, fields, file }: CostSave) => {
	const newPath = file ? await uploadReceipt('costs/', file) : undefined;
	const row = {
		...fields,
		receipt_path: newPath ?? fields.receipt_path,
	};

	try {
		if (id === undefined) {
			await getSupabase().from('costs').insert(row).throwOnError();
		} else {
			await getSupabase().from('costs').update(row).eq('id', id).throwOnError();
		}
	} catch (error) {
		// No cost points at the invoice just uploaded, and a receipt can hold personal data.
		if (newPath) {
			await removeReceipt(newPath);
		}

		throw error;
	}

	// Only an invoice in costs/ goes: a cost from a claim points at the claim's receipt in the member's folder, and what
	// was approved stays what was submitted. The event team may not delete invoices, so for them the old one stays.
	if (newPath && fields.receipt_path?.startsWith('costs/')) {
		await removeReceipt(fields.receipt_path);
	}
};

// Saves a cost from the panel, a new one or a change, with its invoice. A new cost says where it went: under its
// event, or under "Algemeen".
export const useSaveCost = () => useSave({
	save: saveCost,
	success: (cost) => (cost.id === undefined ? `Toegevoegd onder ${cost.groupName}.` : 'Opgeslagen.'),
	failure: 'Niet opgeslagen. Probeer het opnieuw.',
	refresh: [['money'], ['events']],
});

const removeCost = async (cost: CostRow): Promise<void> => {
	await getSupabase().from('costs').delete().eq('id', cost.id).throwOnError();

	// Only an invoice in costs/ goes with it: a claim's receipt in the member's folder stays with the claim.
	if (cost.receipt_path?.startsWith('costs/')) {
		await removeReceipt(cost.receipt_path);
	}
};

// Removes a cost: "Kosten weghalen" in the panel. Its invoice goes with it, after the row.
export const useRemoveCost = () => useSave({
	save: removeCost,
	success: (cost) => `${cost.description} is weggehaald.`,
	failure: 'Niet weggehaald. Probeer het opnieuw.',
	refresh: [['money'], ['events']],
});
