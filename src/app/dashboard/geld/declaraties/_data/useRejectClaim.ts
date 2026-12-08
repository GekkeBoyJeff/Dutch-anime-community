// What: rejects a claim through reject_expense_claim(), with the reason and a word to the member, and loads everything
// in "Geld" again. A toast says whether it worked.
// Why: "Declaratie afkeuren" opens from the side panel of "Geld › Declaraties" and from a claim's own page; its dialog
// only asks, the page rejects. The database refuses a claim of your own, and sends the member both as a push.
// Use: const rejectClaim = useRejectClaim(); rejectClaim.mutate(rejection, { onSuccess: () => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getFirstName } from '@/lib/loadMoney';
import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

// A claim to reject: which one, who claimed it (for the toast), why, and the word to the member.
export type ClaimRejection = {
	claimId: number;
	claimantName: string;
	reason: string;
	// What the member reads beside the reason. Defaults to none.
	message?: string;
};

const rejectClaim = async (rejection: ClaimRejection): Promise<void> => {
	const { error } = await getSupabase().rpc('reject_expense_claim', {
		target_claim: rejection.claimId,
		reason: rejection.reason,
		message: rejection.message,
	});

	if (error) {
		throw error;
	}
};

// A rejected claim leaves the lists of Geld, so everything under 'money' loads again.
export const useRejectClaim = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: rejectClaim,
		// The toast shows as soon as the claim is rejected; the save stays pending until the claims have loaded again.
		onSuccess: (_data, rejection) => {
			notify({ title: `Afgekeurd. ${getFirstName(rejection.claimantName)} krijgt een melding met de reden.` });

			return queryClient.invalidateQueries({ queryKey: ['money'] });
		},
		onError: () => notify({
			type: 'error',
			title: 'Niet afgekeurd. Probeer het opnieuw.',
		}),
	});
};
