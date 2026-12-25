// Edge Function amelia-webhook: where Amelia (the DAC bot, run by the owner) hands what happens in Discord to the
// dashboard, one POST per event, as JSON with a `type` (the event types below): `members` saves her member file
// (save_member_file), `unban` lifts a standing ban, and `role_change` sets a rank the way discord-sync does. The other
// way round, Amelia reads public.discord_actions (DMs and bans the dashboard asks for) herself with the secret key.
//
// Answers, as JSON { status }: saved (with how many members, or the new rank); unknown_member (unban or role_change
// for a Discord ID the dashboard does not know) and not_configured (public.discord_rank_roles is empty), both changing
// nothing; bad_request (the body is not one of the shapes below); error (the database refused).

import { withSupabase } from 'npm:@supabase/server@1.9.2';

import { findRank, loadRankRoles } from '../_shared/discordRank.ts';
import { errorResponse, statusResponse } from '../_shared/respond.ts';

type MemberFileEntry = {
	discord_id: string;
	name: string;
	handle: string;
	avatar_url?: string;
	joined_at?: string;
	last_seen_at?: string;
	in_server: boolean;
};

type MembersEvent = {
	type: 'members';
	members: MemberFileEntry[];
};

type UnbanEvent = {
	type: 'unban';
	discord_id: string;
};

type RoleChangeEvent = {
	type: 'role_change';
	discord_id: string;
	role_ids: string[];
};

type AmeliaEvent = MembersEvent | UnbanEvent | RoleChangeEvent;

// A Discord ID (a "snowflake"): 17 to 20 digits, as text.
const isDiscordId = (value: unknown): value is string => typeof value === 'string' && /^[0-9]{17,20}$/.test(value);

// Checks the shape of what Amelia sent, enough to keep a wrong body out of the database. The table checks do the rest
// (lengths, the Discord ID format).
const isAmeliaEvent = (body: unknown): body is AmeliaEvent => {
	if (typeof body !== 'object' || body === null) {
		return false;
	}

	const event = body as Record<string, unknown>;

	if (event.type === 'members') {
		return Array.isArray(event.members)
			&& event.members.every((member: Record<string, unknown>) => isDiscordId(member?.discord_id)
				&& typeof member.name === 'string'
				&& typeof member.handle === 'string'
				&& typeof member.in_server === 'boolean');
	}

	if (event.type === 'unban') {
		return isDiscordId(event.discord_id);
	}

	if (event.type === 'role_change') {
		return isDiscordId(event.discord_id) && Array.isArray(event.role_ids);
	}

	return false;
};

export default {
	// auth: 'secret': only a caller with the project's secret key gets in. That is Amelia, who already needs the key to
	// read the Discord queue; the browser never has it. ctx.supabaseAdmin writes with that key (role service_role),
	// which skips RLS but only has the grants in migration create_moderation.
	fetch: withSupabase({ auth: 'secret' }, async (req, ctx) => {
		const body: unknown = await req.json().catch(() => undefined);

		if (!isAmeliaEvent(body)) {
			return statusResponse('bad_request', 400);
		}

		const db = ctx.supabaseAdmin;

		if (body.type === 'members') {
			// save_member_file() adds the new people and updates the known ones in one go.
			const { data: saved, error } = await db.rpc('save_member_file', { entries: body.members });

			if (error) {
				return errorResponse(error.message);
			}

			return Response.json({ status: 'saved', members: saved });
		}

		const { data: member, error: memberError } = await db
			.from('members')
			.select('id')
			.eq('discord_id', body.discord_id)
			.maybeSingle();

		if (memberError) {
			return errorResponse(memberError.message);
		}

		if (!member) {
			return statusResponse('unknown_member', 404);
		}

		if (body.type === 'unban') {
			// The trigger on bans writes "ban lifted" in the log.
			const { error } = await db
				.from('bans')
				.update({ lifted_at: new Date().toISOString() })
				.eq('member_id', member.id)
				.is('lifted_at', null);

			if (error) {
				return errorResponse(error.message);
			}

			return statusResponse('saved', 200);
		}

		const { data: rankRoles, error: rankRolesError } = await loadRankRoles(db);

		if (rankRolesError) {
			return errorResponse(rankRolesError.message);
		}

		if (rankRoles.length === 0) {
			return statusResponse('not_configured', 200);
		}

		const rank = findRank(rankRoles, body.role_ids);
		const { error } = await db
			.from('members')
			.update({ rank, rank_synced_at: new Date().toISOString() })
			.eq('id', member.id);

		if (error) {
			return errorResponse(error.message);
		}

		return Response.json({ status: 'saved', rank });
	}),
};
