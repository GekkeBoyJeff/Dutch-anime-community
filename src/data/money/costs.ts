// The costs that "Geld › Kosten", one event's costs in Geld and an event's "Kosten" tab all change through the same
// panel (CostDrawer), which only asks; the page saves. The database decides who may (RLS on costs and on the receipts
// bucket): Geld, and the event team for an event's costs. Only Geld opens a cost it can remove. A cost counts in Geld
// and on its event's "Kosten" and "Na afloop", so every save loads everything under 'money' and 'events' again.

import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import type { CostRow } from '@/lib/loadMoney';
import { resizeImage } from '@/lib/resizeImage';
import type { CostSave } from '@/materials/dashboard/CostDrawer/CostDrawer';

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
