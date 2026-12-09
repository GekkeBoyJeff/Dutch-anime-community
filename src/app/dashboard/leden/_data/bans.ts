// The bans: every ban that stands or was lifted, and giving one. RLS gives bans only to those with access to "Leden";
// ban_member() in the database decides who may ban.

import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';

import { useSave } from '../../_data/useSave';

import type { DossierMember, DossierTicket } from './dossier';

// A ban as the dialog sends it.
export type NewBan = {
	member: DossierMember;
	reason: string;
	// The ticket it is about, when there is one.
	ticket?: DossierTicket;
	// Whether Amelia bans them in Discord too.
	isAlsoInDiscord: boolean;
};

const loadBans = async () => {
	const { data } = await getSupabase()
		.from('bans')
		.select('id, reason, created_at, lifted_at, member:members!bans_member_id_fkey(id, display_name, discord_name, discord_handle, discord_avatar_url), banner:members!bans_banned_by_fkey(display_name, discord_name, discord_avatar_url)')
		.order('created_at', { ascending: false })
		.throwOnError();

	return data.flatMap((ban) => {
		if (!ban.member) {
			return [];
		}

		return [{
			id: ban.id,
			memberId: ban.member.id,
			name: ban.member.display_name ?? ban.member.discord_name,
			handle: `@${ban.member.discord_handle}`,
			avatarUrl: ban.member.discord_avatar_url ?? undefined,
			reason: ban.reason,
			createdAt: ban.created_at,
			liftedAt: ban.lifted_at,
			bannedBy: ban.banner ? ban.banner.display_name ?? ban.banner.discord_name : undefined,
			bannedByAvatarUrl: ban.banner?.discord_avatar_url ?? undefined,
		}];
	});
};

// Every ban, newest first, with the banned member and who banned them, for "Leden › Bans", under ['members', 'bans'],
// so a ban given in a dossier loads them again too.
export const bansQuery = () => queryOptions({
	queryKey: ['members', 'bans'],
	queryFn: loadBans,
});

// Bans a member through ban_member(): "Ban" on a dossier, and the ban dialog that opens by itself after a second red
// warn. With "Ook bannen in Discord" on, Amelia bans them there too and sends a DM with the reason (through the queue
// in the database).
export const useBanMember = () => useSave({
	save: (ban: NewBan) => getSupabase().rpc('ban_member', {
		target_member: ban.member.id,
		reason: ban.reason,
		target_ticket: ban.ticket?.id,
		also_in_discord: ban.isAlsoInDiscord,
	}).throwOnError(),
	success: (ban) => (ban.isAlsoInDiscord
		? `Ban gegeven. Amelia bant ${ban.member.name} in Discord en stuurt een DM.`
		: 'Ban gegeven.'),
	failure: 'Bannen lukte niet. Probeer het opnieuw.',
	refresh: [['members']],
});
