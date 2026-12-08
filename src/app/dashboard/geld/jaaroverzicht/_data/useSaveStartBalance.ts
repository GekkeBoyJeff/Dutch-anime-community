// What: sets the balance on 1 January of a year, and loads everything in "Geld" again. A toast says whether it worked.
// Why: "Saldo op 1 januari aanpassen" on "Geld › Jaaroverzicht"; the year's balance now starts from it. A year without
// a balance gets a new row, otherwise the row changes.
// Use: const saveStartBalance = useSaveStartBalance(); saveStartBalance.mutate({ year, cents, hasStartBalance }, …);

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

// The balance to save: for which year, in cents, and whether that year has one already.
type StartBalance = {
	year: number;
	cents: number;
	hasStartBalance: boolean;
};

const saveStartBalance = async (balance: StartBalance): Promise<void> => {
	const { error } = balance.hasStartBalance
		? await getSupabase().from('money_years').update({ start_balance_cents: balance.cents }).eq('year', balance.year)
		: await getSupabase().from('money_years').insert({
			year: balance.year,
			start_balance_cents: balance.cents,
		});

	if (error) {
		throw error;
	}
};

// The balance changes the year overview, so everything under 'money' loads again.
export const useSaveStartBalance = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: saveStartBalance,
		// The toast shows as soon as the balance is saved; the save stays pending until the overview has loaded again.
		onSuccess: () => {
			notify({ title: 'Opgeslagen.' });

			return queryClient.invalidateQueries({ queryKey: ['money'] });
		},
		onError: () => notify({
			type: 'error',
			title: 'Niet opgeslagen. Probeer het opnieuw.',
		}),
	});
};
