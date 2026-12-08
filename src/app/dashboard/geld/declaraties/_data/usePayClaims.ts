// What: marks approved claims paid through mark_expense_claims_paid(), and loads everything in "Geld" again. A toast
// says whether it worked.
// Why: "Op betaald zetten" for the ticked claims on "Geld › Declaraties" and for one claim on its own page do the
// same. The site never moves money: the treasurer pays in the bank app or in cash first. The database turns each paid
// claim into a cost and sends its member a notification.
// Use: const payClaims = usePayClaims(); payClaims.mutate({ claimIds, successTitle }, { onSuccess: () => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

// Which claims were paid, and what the toast says once they are marked: the list says where the amounts went, a
// claim's own page who gets a notification.
type ClaimsPayment = {
	claimIds: number[];
	successTitle: string;
};

const payClaims = async (payment: ClaimsPayment): Promise<void> => {
	const { error } = await getSupabase().rpc('mark_expense_claims_paid', { target_claims: payment.claimIds });

	if (error) {
		throw error;
	}
};

// A paid claim becomes a cost, so the costs, the claims and the year overview change: everything under 'money' loads
// again.
export const usePayClaims = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: payClaims,
		// The toast shows as soon as the claims are marked paid; the save stays pending until the claims have loaded again.
		onSuccess: (_data, payment) => {
			notify({ title: payment.successTitle });

			return queryClient.invalidateQueries({ queryKey: ['money'] });
		},
		onError: () => notify({
			type: 'error',
			title: 'Niet op betaald gezet. Probeer het opnieuw.',
		}),
	});
};
