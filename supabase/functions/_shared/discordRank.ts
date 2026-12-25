// A member's rank from their Discord roles, the same in discord-sync and amelia-webhook: public.discord_rank_roles
// (kept in Supabase Studio) says which role ID stands for which rank.

import type { SupabaseContext } from 'npm:@supabase/server@1.9.2';

type RankRole = {
	discord_role_id: string;
	rank: string;
};

// The rank roles, highest rank first (the order of the member_rank type), so the first role a member has wins. While
// the table is empty a caller changes nothing and answers not_configured: an empty table would make everyone a member,
// the Oyabun too.
export const loadRankRoles = (admin: SupabaseContext['supabaseAdmin']) => admin
	.from('discord_rank_roles')
	.select('discord_role_id, rank')
	.order('rank', { ascending: false });

// The highest rank these Discord roles give, or member without one.
export const findRank = (rankRoles: RankRole[], roleIds: string[]): string => rankRoles.find((rankRole) => roleIds.includes(rankRole.discord_role_id))?.rank ?? 'member';
