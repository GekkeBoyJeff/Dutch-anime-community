// Edge Function discord-sync: copies the signed-in member's place in the DAC Discord server into their members row:
// their rank, whether they are still in the server, and their Discord name, handle and avatar. The login page calls it
// once, right after someone signs in with Discord. A function, because asking Discord takes the token of Amelia (the
// DAC bot), which must never reach the browser, and the browser may not write the rank columns (the column grants on
// members).
//
// Answers, as JSON { status }: synced (with rank and inServer); not_in_server (the row now says so, with rank member);
// and, changing nothing: not_configured (the Discord secrets or the rank table are missing, as on a local stack),
// no_member (no members row: not a Discord sign-in), discord_error (Discord did not answer as expected), error (the
// database).

import { withSupabase } from 'npm:@supabase/server@1.9.2';

import { findRank, loadRankRoles } from '../_shared/discordRank.ts';
import { errorResponse, statusResponse } from '../_shared/respond.ts';

type DiscordUser = {
	id: string;
	username: string;
	global_name: string | null;
	avatar: string | null;
};

// What Discord sends for GET /guilds/{guild}/members/{user}; only the fields used here.
type DiscordGuildMember = {
	roles: string[];
	user: DiscordUser;
};

// What Discord sends with an error, such as { code: 10007, message: 'Unknown Member' }.
type DiscordError = {
	code?: number;
};

const DISCORD_API = 'https://discord.com/api/v10';

// Only these 404s mean "not in the server": 10007 Unknown Member (not in it, or left) and 10013 Unknown
// User (the Discord account is gone). Any other 404, such as 10004 Unknown Guild (a wrong DISCORD_GUILD_ID,
// or the bot is not in the server), is a setup mistake: treating it as "not in the server" would turn
// everyone who signs in into a member.
const NOT_IN_SERVER_CODES = [10007, 10013];

// Discord's own address for an avatar picture, the same form Supabase Auth stores at sign-in.
const avatarUrl = (user: DiscordUser): string | null =>
	user.avatar ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png` : null;

export default {
	// auth: 'user': only a signed-in user may call this, with their own session token. withSupabase checks
	// that token before this code runs, answers the browser's CORS preflight, and hands over two clients:
	// ctx.supabase (as the user, RLS applies) and ctx.supabaseAdmin (the secret key, used below).
	fetch: withSupabase({ auth: 'user' }, async (_req, ctx) => {
		const botToken = Deno.env.get('DISCORD_BOT_TOKEN');
		const guildId = Deno.env.get('DISCORD_GUILD_ID');

		if (!botToken || !guildId) {
			return statusResponse('not_configured', 200);
		}

		const { data: rankRoles, error: rankRolesError } = await loadRankRoles(ctx.supabaseAdmin);

		if (rankRolesError) {
			return errorResponse(rankRolesError.message);
		}

		if (rankRoles.length === 0) {
			return statusResponse('not_configured', 200);
		}

		// The Discord ID comes from the members row, not from the session: the row was linked by the
		// sign-in trigger from what Discord itself told Supabase Auth, while the user can edit the
		// metadata in their session.
		const { data: member, error: memberError } = await ctx.supabaseAdmin
			.from('members')
			.select('id, discord_id')
			.eq('auth_user_id', ctx.userClaims!.id)
			.maybeSingle();

		if (memberError) {
			return errorResponse(memberError.message);
		}

		if (!member) {
			return statusResponse('no_member', 404);
		}

		const discordResponse = await fetch(`${DISCORD_API}/guilds/${guildId}/members/${member.discord_id}`, {
			headers: { Authorization: `Bot ${botToken}` },
		});

		if (discordResponse.status === 404) {
			const discordError: DiscordError = await discordResponse.json().catch(() => ({}));

			if (NOT_IN_SERVER_CODES.includes(discordError.code ?? 0)) {
				// Without the server, no Discord roles, so no rank above member.
				const { error } = await ctx.supabaseAdmin
					.from('members')
					.update({ in_server: false, rank: 'member', rank_synced_at: new Date().toISOString() })
					.eq('id', member.id);

				if (error) {
					return errorResponse(error.message);
				}

				return statusResponse('not_in_server', 200);
			}
		}

		if (!discordResponse.ok) {
			return Response.json({ status: 'discord_error', discordStatus: discordResponse.status }, { status: 502 });
		}

		const guildMember: DiscordGuildMember = await discordResponse.json();
		const rank = findRank(rankRoles, guildMember.roles);

		// Same fields as the sign-in trigger: the display name (global_name) or else the username.
		const { error } = await ctx.supabaseAdmin
			.from('members')
			.update({
				rank,
				rank_synced_at: new Date().toISOString(),
				in_server: true,
				discord_name: guildMember.user.global_name ?? guildMember.user.username,
				discord_handle: guildMember.user.username,
				discord_avatar_url: avatarUrl(guildMember.user),
			})
			.eq('id', member.id);

		if (error) {
			return errorResponse(error.message);
		}

		return Response.json({ status: 'synced', rank, inServer: true });
	}),
};
