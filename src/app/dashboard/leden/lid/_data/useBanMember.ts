// What: bans a member through ban_member(), in the dashboard and if asked in Discord too, and loads everything in
// "Leden" again. A toast says whether it worked.
// Why: "Ban" on a dossier, and the ban dialog that opens by itself after a second red warn; the dialog only asks, the
// page bans. With "Ook bannen in Discord" on, Amelia bans them there too and sends a DM with the reason (through the
// queue in the database).
// Use: const banMember = useBanMember(); banMember.mutate(ban, { onSuccess: () => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

import type { DossierMember, DossierTicket } from './loadDossier';

// A ban as the dialog sends it.
export type NewBan = {
	member: DossierMember;
	reason: string;
	// The ticket it is about. Defaults to none.
	ticket?: DossierTicket;
	// Whether Amelia bans them in Discord too.
	isAlsoInDiscord: boolean;
};

const banMember = async (ban: NewBan): Promise<void> => {
	const { error } = await getSupabase().rpc('ban_member', {
		target_member: ban.member.id,
		reason: ban.reason,
		target_ticket: ban.ticket?.id,
		also_in_discord: ban.isAlsoInDiscord,
	});

	if (error) {
		throw error;
	}
};

// A ban changes the dossier, the member's status in the lists, "Bans" and the log, so everything under 'members' loads
// again.
export const useBanMember = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: banMember,
		// The toast shows as soon as the ban is given; the save stays pending until the dossier has loaded again.
		onSuccess: (_data, ban) => {
			notify({
				title: ban.isAlsoInDiscord
					? `Ban gegeven. Amelia bant ${ban.member.name} in Discord en stuurt een DM.`
					: 'Ban gegeven.',
			});

			return queryClient.invalidateQueries({ queryKey: ['members'] });
		},
		onError: () => notify({
			title: 'Bannen lukte niet. Probeer het opnieuw.',
			type: 'error',
		}),
	});
};
