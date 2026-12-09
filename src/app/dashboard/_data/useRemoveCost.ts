// What: removes a cost, and loads Geld and the events again. A toast says whether it worked.
// Why: "Kosten weghalen" in the cost panel (CostDrawer) on "Geld › Kosten", one event's costs in Geld and an event's
// "Kosten" tab; the panel only asks, the page removes. Only Geld opens a cost it can remove.
// Use: const removeCost = useRemoveCost(); removeCost.mutate(cost, { onSuccess: () => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { CostRow } from '@/lib/loadMoney';
import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

const removeCost = async (cost: CostRow): Promise<void> => {
	const { error } = await getSupabase().from('costs').delete().eq('id', cost.id);

	if (error) {
		throw error;
	}
};

// A cost counts in Geld and on its event's "Kosten" and "Na afloop", so everything under 'money' and 'events' loads
// again.
export const useRemoveCost = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: removeCost,
		// The toast shows as soon as the cost is removed; the removal stays pending until the costs have loaded again.
		onSuccess: (_data, cost) => {
			notify({ title: `${cost.description} is weggehaald.` });

			return Promise.all([
				queryClient.invalidateQueries({ queryKey: ['money'] }),
				queryClient.invalidateQueries({ queryKey: ['events'] }),
			]);
		},
		onError: () => notify({
			type: 'error',
			title: 'Niet weggehaald. Probeer het opnieuw.',
		}),
	});
};
