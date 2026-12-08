// What: gives a member a yellow or red warn through give_warn(), about one of their tickets or a message in Discord,
// and loads everything in "Leden" again; it returns whether a second red now counts, a reason to ban. A toast says
// whether it worked.
// Why: "Warn geven" on a dossier; its dialog only asks, the page gives the warn. give_warn() does the rest in the
// database: the count, two yellows becoming a red, the push for the member, the DM for Amelia.
// Use: const giveWarn = useGiveWarn(); giveWarn.mutate(warn, { onSuccess: (isBanSuggested) => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

import type { DossierMember, DossierTicket, WarnColour } from './loadDossier';

// A warn as the dialog sends it: about one of the member's tickets, or about a message in Discord.
export type NewWarn = {
	member: DossierMember;
	colour: WarnColour;
	reason: string;
	// The ticket it is about. Defaults to none: it is about a message in Discord.
	ticket?: DossierTicket;
	// The link of the message in Discord it is about. Defaults to none: it is about a ticket.
	discordLink?: string;
};

const giveWarn = async (warn: NewWarn): Promise<boolean> => {
	const { data, error } = await getSupabase().rpc('give_warn', {
		target_member: warn.member.id,
		warn_colour: warn.colour,
		reason: warn.reason,
		target_ticket: warn.ticket?.id,
		discord_link: warn.discordLink,
	});

	if (error) {
		throw error;
	}

	return data[0]?.suggests_ban ?? false;
};

// A warn changes the dossier, the member's status in the lists and the log, so everything under 'members' loads again.
export const useGiveWarn = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: giveWarn,
		// The toast shows as soon as the warn is given; the save stays pending until the dossier has loaded again.
		onSuccess: (_isBanSuggested, warn) => {
			notify({ title: `Warn gegeven. Amelia stuurt ${warn.member.name} een DM.` });

			return queryClient.invalidateQueries({ queryKey: ['members'] });
		},
		onError: () => notify({
			title: 'De warn is niet gegeven. Probeer het opnieuw.',
			type: 'error',
		}),
	});
};
