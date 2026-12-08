// Edge Function amelia-webhook: where Amelia (the DAC bot, run by the owner) hands what happens in Discord to the
// dashboard. One POST per event, as JSON with a `type`:
//
//   ticket       Ticket Tool closed a ticket and posted it in #ticket-logs; Amelia read it. Writes the ticket (by its
//                number, so sending it again updates it) and who was in it, matched on Discord ID.
//                { type, ticket: { number, subject, opened_by?, closed_by?, opened_at?, closed_at, transcript_url?,
//                  log_message_url?, messages: [{ discord_id, name, sent_at, text, avatar_url? }] } }
//                opened_by / closed_by are { discord_id, name }.
//   members      Amelia's member file: the people in the server. Adds whoever is new and updates the known ones: name,
//                handle, photo, whether they are in the server, when they joined and when they were last seen. A
//                deleted account keeps its wiped name, handle and photo. Rank and profile fields stay as they are.
//                { type, members: [{ discord_id, name, handle, avatar_url?, joined_at?, last_seen_at?, in_server }] }
//   unban        Someone was unbanned (after the separate unban server). Lifts their standing ban here.
//                { type, discord_id }
//   role_change  Someone's roles changed in Discord. Sets their rank the same way discord-sync does: the highest rank
//                of their roles in public.discord_rank_roles, or member without one.
//                { type, discord_id, role_ids: [] }
//
// The other way round, Amelia reads public.discord_actions (DMs and bans the dashboard asks for) herself with the
// secret key and fills in done_at.
//
// Answers, as JSON { status }:
//   saved           written (also gives what: the ticket number, how many members, …)
//   unknown_member  unban or role_change for a Discord ID the dashboard does not know; nothing changed
//   not_configured  role_change while public.discord_rank_roles is empty; nothing changed
//   bad_request     the body is not one of the shapes above
//   error           the database refused

import { withSupabase } from 'npm:@supabase/server@1.9.2';

type Person = {
	discord_id: string;
	name: string;
};

type TicketMessage = Person & {
	sent_at: string;
	text: string;
	avatar_url?: string;
};

type TicketEvent = {
	type: 'ticket';
	ticket: {
		number: string;
		subject: string;
		opened_by?: Person;
		closed_by?: Person;
		opened_at?: string;
		closed_at: string;
		transcript_url?: string;
		log_message_url?: string;
		messages: TicketMessage[];
	};
};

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

type AmeliaEvent = TicketEvent | MembersEvent | UnbanEvent | RoleChangeEvent;

// A Discord ID (a "snowflake"): 17 to 20 digits, as text.
const isDiscordId = (value: unknown): value is string => typeof value === 'string' && /^[0-9]{17,20}$/.test(value);

const errorResponse = (message: string): Response => Response.json({ status: 'error', message }, { status: 500 });

const badRequest = (): Response => Response.json({ status: 'bad_request' }, { status: 400 });

// Checks the shape of what Amelia sent, enough to keep a wrong body out of the database. The table checks do the rest
// (lengths, the Discord ID format, https links).
const isAmeliaEvent = (body: unknown): body is AmeliaEvent => {
	if (typeof body !== 'object' || body === null) {
		return false;
	}

	const event = body as Record<string, unknown>;

	if (event.type === 'ticket') {
		const ticket = event.ticket as Record<string, unknown> | undefined;

		return typeof ticket?.number === 'string'
			&& typeof ticket.subject === 'string'
			&& typeof ticket.closed_at === 'string'
			&& Array.isArray(ticket.messages)
			&& ticket.messages.every((message: Record<string, unknown>) => isDiscordId(message?.discord_id)
				&& typeof message.name === 'string'
				&& typeof message.text === 'string');
	}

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
			return badRequest();
		}

		const db = ctx.supabaseAdmin;

		if (body.type === 'ticket') {
			const { ticket } = body;
			const { data: saved, error: ticketError } = await db
				.from('tickets')
				.upsert({
					number: ticket.number,
					subject: ticket.subject,
					opened_by_discord_id: ticket.opened_by?.discord_id ?? null,
					opened_by_name: ticket.opened_by?.name ?? null,
					closed_by_discord_id: ticket.closed_by?.discord_id ?? null,
					closed_by_name: ticket.closed_by?.name ?? null,
					opened_at: ticket.opened_at ?? null,
					closed_at: ticket.closed_at,
					transcript_url: ticket.transcript_url ?? null,
					log_message_url: ticket.log_message_url ?? null,
					messages: ticket.messages.map((message) => ({
						discord_id: message.discord_id,
						name: message.name,
						sent_at: message.sent_at,
						text: message.text,
					})),
				}, { onConflict: 'number' })
				.select('id')
				.single();

			if (ticketError) {
				return errorResponse(ticketError.message);
			}

			// Everyone who wrote in the ticket, with their number of messages. The one who closed it is in it too, also
			// without a message of their own.
			const participants = new Map<string, { name: string; avatar_url: string | null; message_count: number }>();

			for (const message of ticket.messages) {
				const participant = participants.get(message.discord_id);

				participants.set(message.discord_id, {
					name: message.name,
					avatar_url: message.avatar_url ?? participant?.avatar_url ?? null,
					message_count: (participant?.message_count ?? 0) + 1,
				});
			}

			if (ticket.closed_by && !participants.has(ticket.closed_by.discord_id)) {
				participants.set(ticket.closed_by.discord_id, {
					name: ticket.closed_by.name,
					avatar_url: null,
					message_count: 0,
				});
			}

			const { error: participantsError } = await db
				.from('ticket_participants')
				.upsert([...participants].map(([discordId, participant]) => ({
					ticket_id: saved.id,
					discord_id: discordId,
					...participant,
				})), { onConflict: 'ticket_id,discord_id' });

			if (participantsError) {
				return errorResponse(participantsError.message);
			}

			return Response.json({ status: 'saved', ticket: ticket.number, participants: participants.size });
		}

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
			return Response.json({ status: 'unknown_member' }, { status: 404 });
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

			return Response.json({ status: 'saved' });
		}

		// Highest rank first (the order of the member_rank type), so the first role the member has wins.
		const { data: rankRoles, error: rankRolesError } = await db
			.from('discord_rank_roles')
			.select('discord_role_id, rank')
			.order('rank', { ascending: false });

		if (rankRolesError) {
			return errorResponse(rankRolesError.message);
		}

		// An empty table would make everyone a member, the Oyabun too. Better to change nothing.
		if (rankRoles.length === 0) {
			return Response.json({ status: 'not_configured' });
		}

		const rank = rankRoles.find((rankRole: { discord_role_id: string }) => body.role_ids.includes(rankRole.discord_role_id))?.rank ?? 'member';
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
