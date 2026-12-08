// What: adds an income, or changes one, and loads everything in "Geld" again. A toast says whether it worked.
// Why: "Inkomsten toevoegen" and a click on an income on "Geld › Inkomsten" open the same dialog; the dialog only asks,
// the page saves. The database refuses a Ko-fi income from the browser: the webhook stores those.
// Use: const saveIncome = useSaveIncome(); saveIncome.mutate({ id, fields }, { onSuccess: () => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { IncomeKind } from '@/lib/loadMoney';
import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

// The columns of an income that the dialog fills in.
export type IncomeFields = {
	kind: IncomeKind;
	source: string;
	description: string | null;
	amount_cents: number;
	received_on: string;
	event_id: number | null;
};

// An income to save: the id of the one to change, or none for a new one, and its fields.
type IncomeSave = {
	id?: number;
	fields: IncomeFields;
};

const saveIncome = async ({ id, fields }: IncomeSave): Promise<void> => {
	const { error } = id === undefined
		? await getSupabase().from('incomes').insert(fields)
		: await getSupabase().from('incomes').update(fields).eq('id', id);

	if (error) {
		throw error;
	}
};

// An income counts on "Inkomsten", "Kosten" and the year overview, so everything under 'money' loads again.
export const useSaveIncome = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: saveIncome,
		// The toast shows as soon as the income is saved; the save stays pending until the incomes have loaded again.
		onSuccess: (_data, income) => {
			notify({ title: income.id === undefined ? 'Toegevoegd onder Inkomsten.' : 'Opgeslagen.' });

			return queryClient.invalidateQueries({ queryKey: ['money'] });
		},
		onError: () => notify({
			type: 'error',
			title: 'Niet opgeslagen. Probeer het opnieuw.',
		}),
	});
};
