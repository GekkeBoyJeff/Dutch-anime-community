// The warns of a member: giving one and revoking one that was wrong; the warns themselves load with the dossier.
// give_warn() and revoke_warn() let only those with edit access to "Leden" do it, never on themselves, and do the rest
// in the database: the count, two yellows becoming a red, the push for the member, the DM for Amelia, the log.

import type { DossierMember, DossierTicket } from '@/data/members/dossier';
import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import type { Enums } from '@/types/database.types';


// A warn as the dialog sends it: about one of the member's tickets, or about a message in Discord.
export type NewWarn = {
	member: DossierMember;
	colour: Enums<'warn_colour'>;
	reason: string;
	// The ticket it is about; without one it is about a message in Discord.
	ticket?: DossierTicket;
	// The link of the message in Discord it is about; without one it is about a ticket.
	discordLink?: string;
};

// Which warn to revoke, and why.
type WarnRevoke = {
	warnId: number;
	reason: string;
};

// Gives a yellow or red warn: "Warn geven" on a dossier. It returns whether a second red now counts, a reason to ban.
export const useGiveWarn = () => useSave({
	save: async (warn: NewWarn) => {
		const { data } = await getSupabase().rpc('give_warn', {
			target_member: warn.member.id,
			warn_colour: warn.colour,
			reason: warn.reason,
			target_ticket: warn.ticket?.id,
			discord_link: warn.discordLink,
		}).throwOnError();

		return data[0]?.suggests_ban ?? false;
	},
	success: (warn) => `Warn gegeven. Amelia stuurt ${warn.member.name} een DM.`,
	failure: 'De warn is niet gegeven. Probeer het opnieuw.',
	refresh: [['members']],
});

// Revokes a warn with the reason, which goes into the log: "Intrekken" in the history of a dossier. A red that two
// yellows became gives the older yellow back.
export const useRevokeWarn = () => useSave({
	save: (revoke: WarnRevoke) => getSupabase().rpc('revoke_warn', {
		target_warn: revoke.warnId,
		reason: revoke.reason,
	}).throwOnError(),
	success: 'Warn ingetrokken.',
	failure: 'Intrekken lukte niet. Probeer het opnieuw.',
	refresh: [['members']],
});
