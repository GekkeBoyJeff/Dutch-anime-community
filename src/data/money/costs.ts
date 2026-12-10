// The costs that "Geld › Kosten", one event's costs in Geld and an event's "Kosten" tab all change through the same
// panel (CostDrawer), which only asks; the page saves. The database decides who may (RLS on costs and on the receipts
// bucket): Geld, and the event team for an event's costs. Only Geld opens a cost it can remove. A cost counts in Geld
// and on its event's "Kosten" and "Na afloop", so every save loads everything under 'money' and 'events' again.
// A cost as the database gives it (CostRow, with the claim it came from) becomes a row of MoneyList through toCostRow.

import type { MoneyEvent } from '@/data/money/moneyEvents';
import type { PeopleNames } from '@/data/money/moneyPeople';
import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import { getFirstName } from '@/lib/members/getFirstName';
import { buildClaimUrl } from '@/lib/money/buildClaimUrl';
import { COST_CATEGORIES } from '@/lib/money/costCategories';
import { resizeImage } from '@/lib/resizeImage';
import type { CostSave } from '@/materials/dashboard/CostDrawer/CostDrawer';
import type { MoneyListRow } from '@/materials/dashboard/MoneyList/MoneyList';
import type { Tables } from '@/types/database.types';

// A cost with, for a paid claim, who claimed it.
export type CostRow = Tables<'costs'> & {
	expense_claims: { member_id: number } | null;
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
	const claimantId = cost.expense_claims?.member_id;
	const claimant = claimantId === undefined ? undefined : people.get(claimantId);
	const parts: string[] = [];

	if (isEventShown) {
		parts.push(cost.event_id === null ? 'Algemeen' : events.get(cost.event_id)?.name ?? 'Algemeen');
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
				color: COST_CATEGORIES[cost.category].color,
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

// Uploads a new invoice into the costs/ folder of the receipts bucket and returns where it is. A photo of the invoice
// is made smaller first; a PDF goes up as it is.
const uploadInvoice = async (file: File): Promise<string> => {
	const invoice = await resizeImage(file, 2000, 2000);
	const extension = invoice.name.split('.').pop()?.toLowerCase() ?? 'pdf';
	const path = `costs/${crypto.randomUUID()}.${extension}`;

	await getSupabase().storage.from('receipts').throwOnError().upload(path, invoice, { contentType: invoice.type });

	return path;
};

// Adds a cost (without an id) or changes the cost with this id. A new invoice is uploaded first.
const saveCost = async ({ id, fields, file }: CostSave) => {
	const row = {
		...fields,
		receipt_path: file ? await uploadInvoice(file) : fields.receipt_path,
	};

	if (id === undefined) {
		await getSupabase().from('costs').insert(row).throwOnError();
		return;
	}

	await getSupabase().from('costs').update(row).eq('id', id).throwOnError();
};

// Saves a cost from the panel, a new one or a change, with its invoice. A new cost says where it went: under its
// event, or under "Algemeen".
export const useSaveCost = () => useSave({
	save: saveCost,
	success: (cost) => (cost.id === undefined ? `Toegevoegd onder ${cost.groupName}.` : 'Opgeslagen.'),
	failure: 'Niet opgeslagen. Probeer het opnieuw.',
	refresh: [['money'], ['events']],
});

// Removes a cost: "Kosten weghalen" in the panel.
export const useRemoveCost = () => useSave({
	save: (cost: CostRow) => getSupabase().from('costs').delete().eq('id', cost.id).throwOnError(),
	success: (cost) => `${cost.description} is weggehaald.`,
	failure: 'Niet weggehaald. Probeer het opnieuw.',
	refresh: [['money'], ['events']],
});
