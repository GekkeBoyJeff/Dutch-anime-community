// Edge Function discord-sync: copies the signed-in member's place in the DAC Discord server into their
// members row: their rank, whether they are still in the server, and their Discord name, handle and avatar.
// The login page calls it once, right after someone signs in with Discord.
//
// Why a function and not the browser: asking Discord for someone's roles takes the token of Amelia (the DAC
// bot), which must never reach the browser, and the rank columns cannot be written from the browser (see
// the column grants in the members migration). This function writes them with the secret key.
//
// How the rank is found: Discord lists the member's role IDs; the table public.discord_rank_roles says which
// role ID stands for which rank (the owner keeps it up to date in Supabase Studio). The highest rank wins; with
// none of those roles, someone is a 'member'.
//
// Answers, as JSON { status }:
//   synced          the row is up to date (also gives rank and inServer)
//   not_in_server   Discord says this person is not in the server; the row now says so, with rank member
//   not_configured  the secrets DISCORD_BOT_TOKEN / DISCORD_GUILD_ID or the rank table are missing (the
//                   local state); nothing changed
//   no_member       the signed-in user has no members row (not a Discord sign-in); nothing changed
//   discord_error   Discord did not answer as expected; nothing changed
//   error           the database refused; nothing changed

import { withSupabase } from 'npm:@supabase/server@1.9.2';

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

type RankRole = {
	discord_role_id: string;
	rank: string;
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
			return Response.json({ status: 'not_configured' });
		}

		// Highest rank first (the order of the member_rank type), so the first role the member has wins.
		const { data: rankRoles, error: rankRolesError } = await ctx.supabaseAdmin
			.from('discord_rank_roles')
			.select('discord_role_id, rank')
			.order('rank', { ascending: false });

		if (rankRolesError) {
			return Response.json({ status: 'error', message: rankRolesError.message }, { status: 500 });
		}

		// An empty table would make everyone a member, the Oyabun too. Better to change nothing.
		if (rankRoles.length === 0) {
			return Response.json({ status: 'not_configured' });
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
			return Response.json({ status: 'error', message: memberError.message }, { status: 500 });
		}

		if (!member) {
			return Response.json({ status: 'no_member' }, { status: 404 });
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
					return Response.json({ status: 'error', message: error.message }, { status: 500 });
				}

				return Response.json({ status: 'not_in_server' });
			}
		}

		if (!discordResponse.ok) {
			return Response.json({ status: 'discord_error', discordStatus: discordResponse.status }, { status: 502 });
		}

		const guildMember: DiscordGuildMember = await discordResponse.json();
		const rank = rankRoles.find((rankRole: RankRole) => guildMember.roles.includes(rankRole.discord_role_id))?.rank ?? 'member';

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
			return Response.json({ status: 'error', message: error.message }, { status: 500 });
		}

		return Response.json({ status: 'synced', rank, inServer: true });
	}),
};
