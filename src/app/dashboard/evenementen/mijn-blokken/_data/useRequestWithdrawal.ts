// What: asks through request_withdrawal() to be taken out of a stretch of the viewer's own blocks ("Ik kan toch
// niet"), and loads the events again. A toast says it was sent, or that it did not work.
// Why: once a con's roster is fixed, getting out is a request the event team decides on "Mijn blokken"; until then the
// viewer stays on the roster.
// Use: const requestWithdrawal = useRequestWithdrawal(); requestWithdrawal.mutate({ blockIds, reason, contactName });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

// Which blocks to get out of, and why.
type WithdrawalRequest = {
	blockIds: number[];
	// Why, in the viewer's own words. Defaults to none.
	reason?: string;
	// Who on the event team decides, for the toast.
	contactName: string;
};

const requestWithdrawal = async ({ blockIds, reason }: WithdrawalRequest): Promise<void> => {
	const { error } = await getSupabase().rpc('request_withdrawal', {
		chosen_blocks: blockIds,
		reason,
	});

	if (error) {
		throw error;
	}
};

export const useRequestWithdrawal = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: requestWithdrawal,
		// The toast shows as soon as the request is sent; the save stays pending until the events have loaded again.
		onSuccess: (_data, { contactName }) => {
			notify({ title: `Verstuurd. ${contactName} beslist; tot dan sta je erop.` });

			return queryClient.invalidateQueries({ queryKey: ['events'] });
		},
		onError: () => notify({
			title: 'Versturen lukte niet. Probeer het opnieuw.',
			type: 'error',
		}),
	});
};
