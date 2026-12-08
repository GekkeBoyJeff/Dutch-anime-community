// What: removes an income, and loads everything in "Geld" again. A toast says whether it worked.
// Why: "Inkomsten weghalen" in the dialog of an income on "Geld › Inkomsten"; the dialog only asks, the page removes.
// Use: const removeIncome = useRemoveIncome(); removeIncome.mutate(income, { onSuccess: () => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { IncomeRow } from '@/lib/loadMoney';
import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

const removeIncome = async (income: IncomeRow): Promise<void> => {
	const { error } = await getSupabase().from('incomes').delete().eq('id', income.id);

	if (error) {
		throw error;
	}
};

// An income counts on "Inkomsten", "Kosten" and the year overview, so everything under 'money' loads again.
export const useRemoveIncome = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: removeIncome,
		// The toast shows as soon as the income is removed; the save stays pending until the incomes have loaded again.
		onSuccess: (_data, income) => {
			notify({ title: `${income.source} is weggehaald.` });

			return queryClient.invalidateQueries({ queryKey: ['money'] });
		},
		onError: () => notify({
			type: 'error',
			title: 'Niet weggehaald. Probeer het opnieuw.',
		}),
	});
};
