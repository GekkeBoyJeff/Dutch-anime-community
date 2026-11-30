// What: saves a cost from the cost form (a new one, or a change to one, with its invoice), and removes a cost.
// Why: Geld › Kosten, one event's costs in Geld and an event's "Kosten" tab all open the same form, so they save the
// same way. The database decides who may (RLS on costs and on the receipts bucket): Geld, and the event team for an
// event's costs.
// Use: <CostDrawer onSave={saveCost} onRemove={removeCost} … />

import { resizeImage } from '@/lib/resizeImage';
import { getSupabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';

type Enums = Database['public']['Enums'];

// The columns of a cost that the cost form fills in.
export type CostFields = {
	event_id: number | null;
	description: string;
	category: Enums['cost_category'] | null;
	amount_cents: number;
	spent_on: string;
	paid_with: Enums['cost_paid_with'] | null;
	// The invoice the cost has now. A new file passed to saveCost takes its place.
	receipt_path: string | null;
};

// Uploads a new invoice into the costs/ folder of the receipts bucket, which only Geld and the event team may write,
// and returns where it is. A photo of the invoice is made smaller first; a PDF goes up as it is.
const uploadInvoice = async (file: File): Promise<string> => {
	const invoice = await resizeImage(file, 2000, 2000);
	const extension = invoice.name.split('.').pop()?.toLowerCase() ?? 'pdf';
	const path = `costs/${crypto.randomUUID()}.${extension}`;
	const { error } = await getSupabase().storage.from('receipts').upload(path, invoice, { contentType: invoice.type });

	if (error) {
		throw error;
	}

	return path;
};

// Adds a cost (without an id) or changes the cost with this id. A new invoice is uploaded first.
export const saveCost = async (id: number | undefined, fields: CostFields, file?: File): Promise<void> => {
	const row = {
		...fields,
		receipt_path: file ? await uploadInvoice(file) : fields.receipt_path,
	};
	const { error } = id === undefined
		? await getSupabase().from('costs').insert(row)
		: await getSupabase().from('costs').update(row).eq('id', id);

	if (error) {
		throw error;
	}
};

// Removes the cost with this id.
export const removeCost = async (id: number): Promise<void> => {
	const { error } = await getSupabase().from('costs').delete().eq('id', id);

	if (error) {
		throw error;
	}
};
