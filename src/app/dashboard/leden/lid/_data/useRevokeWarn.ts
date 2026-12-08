// What: revokes a warn that was wrong through revoke_warn(), with the reason, and loads everything in "Leden" again. A
// toast says whether it worked.
// Why: "Intrekken" in the history of a dossier; its dialog only asks, the page revokes. The reason goes into the log,
// and a red that two yellows became gives the older yellow back (in the database).
// Use: const revokeWarn = useRevokeWarn(); revokeWarn.mutate({ warnId, reason }, { onSuccess: () => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

// Which warn to revoke, and why.
type WarnRevoke = {
	warnId: number;
	reason: string;
};

const revokeWarn = async (revoke: WarnRevoke): Promise<void> => {
	const { error } = await getSupabase().rpc('revoke_warn', {
		target_warn: revoke.warnId,
		reason: revoke.reason,
	});

	if (error) {
		throw error;
	}
};

// Revoking changes the dossier, the member's status in the lists and the log, so everything under 'members' loads
// again.
export const useRevokeWarn = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: revokeWarn,
		// The toast shows as soon as the warn is revoked; the save stays pending until the dossier has loaded again.
		onSuccess: () => {
			notify({ title: 'Warn ingetrokken.' });

			return queryClient.invalidateQueries({ queryKey: ['members'] });
		},
		onError: () => notify({
			title: 'Intrekken lukte niet. Probeer het opnieuw.',
			type: 'error',
		}),
	});
};
