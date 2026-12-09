// What: saves a cost from the cost panel (a new one, or a change to one, with its invoice), and loads Geld and the
// events again. A toast says whether it worked.
// Why: "Geld › Kosten", one event's costs in Geld and an event's "Kosten" tab all open the same panel (CostDrawer),
// which only asks; the page saves. The database decides who may (RLS on costs and on the receipts bucket): Geld, and
// the event team for an event's costs.
// Use: const saveCost = useSaveCost(); saveCost.mutate(cost, { onSuccess: () => … }); with the cost CostDrawer confirms.

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { resizeImage } from '@/lib/resizeImage';
import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';
import type { CostSave } from '@/materials/dashboard/CostDrawer/CostDrawer';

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
const saveCost = async ({ id, fields, file }: CostSave): Promise<void> => {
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

// A cost counts in Geld and on its event's "Kosten" and "Na afloop", so everything under 'money' and 'events' loads
// again.
export const useSaveCost = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: saveCost,
		// The toast shows as soon as the cost is saved; the save stays pending until the costs have loaded again. A new
		// cost says where it went: under its event, or under "Algemeen".
		onSuccess: (_data, cost) => {
			notify({ title: cost.id === undefined ? `Toegevoegd onder ${cost.groupName}.` : 'Opgeslagen.' });

			return Promise.all([
				queryClient.invalidateQueries({ queryKey: ['money'] }),
				queryClient.invalidateQueries({ queryKey: ['events'] }),
			]);
		},
		onError: () => notify({
			type: 'error',
			title: 'Niet opgeslagen. Probeer het opnieuw.',
		}),
	});
};
