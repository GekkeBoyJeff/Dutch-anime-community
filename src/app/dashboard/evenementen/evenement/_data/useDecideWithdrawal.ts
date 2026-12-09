// What: decides a request "Ik kan toch niet" of someone on a con's staff: out of the roster, or left in; then loads the
// events again. A toast says what happened.
// Why: the panel beside the roster on a con's "Rooster" tab. decide_withdrawal() takes them out of their blocks in the
// same step and tells them, so a request is never half decided.
// Use: const decideWithdrawal = useDecideWithdrawal(); decideWithdrawal.mutate({ request, isRemoved, name });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { ConventionWithdrawal } from '@/lib/loadConvention';
import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

// The request, what was decided, and who asked, for the toast.
type WithdrawalDecision = {
	request: ConventionWithdrawal;
	// True to take the person out of the roster, false to leave them in.
	isRemoved: boolean;
	// Their name. Defaults to none: the toast says "Deze persoon".
	name?: string;
};

const decideWithdrawal = async ({ request, isRemoved }: WithdrawalDecision): Promise<void> => {
	const { error } = await getSupabase().rpc('decide_withdrawal', {
		target_withdrawal: request.id,
		remove: isRemoved,
	});

	if (error) {
		throw error;
	}
};

export const useDecideWithdrawal = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: decideWithdrawal,
		// The toast shows as soon as it is decided; the save stays pending until the con has loaded again.
		onSuccess: (_data, { isRemoved, name = 'Deze persoon' }) => {
			notify({
				title: isRemoved
					? `${name} staat er niet meer in. De staff ziet het gat en kan het vullen.`
					: `${name} blijft staan en krijgt een melding.`,
			});

			return queryClient.invalidateQueries({ queryKey: ['events'] });
		},
		onError: () => notify({
			title: 'Dat lukte niet. Probeer het opnieuw.',
			type: 'error',
		}),
	});
};
