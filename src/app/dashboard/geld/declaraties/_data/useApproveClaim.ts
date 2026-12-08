// What: approves an open claim through approve_expense_claim(), and loads everything in "Geld" again. A toast says
// whether it worked.
// Why: "Goedkeuren" in the side panel of "Geld › Declaraties" and on a claim's own page do the same. The database
// checks the rules: only Geld approves, and nobody approves their own claim. The approved claim then waits to be paid.
// Use: const approveClaim = useApproveClaim(); approveClaim.mutate({ claimId, successTitle }, { onSuccess: () => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

// Which claim to approve, and what the toast says once it is: the list names the claim, its own page does not.
type ClaimApproval = {
	claimId: number;
	successTitle: string;
};

const approveClaim = async (approval: ClaimApproval): Promise<void> => {
	const { error } = await getSupabase().rpc('approve_expense_claim', { target_claim: approval.claimId });

	if (error) {
		throw error;
	}
};

// An approved claim moves to "Te betalen" and counts in what is still to pay, so everything under 'money' loads again.
export const useApproveClaim = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: approveClaim,
		// The toast shows as soon as the claim is approved; the save stays pending until the claims have loaded again.
		onSuccess: (_data, approval) => {
			notify({ title: approval.successTitle });

			return queryClient.invalidateQueries({ queryKey: ['money'] });
		},
		onError: () => notify({
			type: 'error',
			title: 'Niet goedgekeurd. Probeer het opnieuw.',
		}),
	});
};
