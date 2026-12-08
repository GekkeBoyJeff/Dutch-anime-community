// What: loads every ban, standing and lifted, newest first, with the banned member and who banned them, as a query.
// Why: "Leden › Bans" lists who is banned now and the bans that were lifted. RLS gives bans only to those with access
// to "Leden".
// Use: const bans = useQuery(bansQuery());

import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';

// One ban as the list shows it.
type BanRow = {
	id: number;
	memberId: number;
	name: string;
	handle: string;
	avatarUrl?: string;
	reason: string;
	createdAt: string;
	liftedAt: string | null;
	bannedBy?: string;
	bannedByAvatarUrl?: string;
};

const loadBans = async (): Promise<BanRow[]> => {
	const { data, error } = await getSupabase()
		.from('bans')
		.select('id, reason, created_at, lifted_at, member:members!bans_member_id_fkey(id, display_name, discord_name, discord_handle, discord_avatar_url), banner:members!bans_banned_by_fkey(display_name, discord_name, discord_avatar_url)')
		.order('created_at', { ascending: false });

	if (error) {
		throw error;
	}

	const rows: BanRow[] = [];

	for (const ban of data) {
		if (!ban.member) {
			continue;
		}

		rows.push({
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
		});
	}

	return rows;
};

// The bans under the key ['members', 'bans'], so a ban given in a dossier loads them again too.
export const bansQuery = () => queryOptions({
	queryKey: ['members', 'bans'],
	queryFn: loadBans,
});
