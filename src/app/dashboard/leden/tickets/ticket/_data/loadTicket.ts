// What: loads one closed Discord ticket with its conversation and its people, and for those who are members their rank
// and where they stand, as a query; null when there is no such ticket.
// Why: the ticket's page and its transcript (&deel=transcript) show the same ticket. RLS gives tickets to the
// moderation ranks only, so for anyone else it does not exist.
// Use: const ticket = useQuery(ticketQuery(ticketId));

import { queryOptions } from '@tanstack/react-query';

import { RANK_LABELS } from '@/lib/dashboardModules';
import type { Rank } from '@/lib/dashboardModules';
import { getStanding, getStandingTag } from '@/lib/getStanding';
import type { StandingTag } from '@/lib/getStanding';
import { getSupabase } from '@/lib/supabase';
import type { Json } from '@/types/database.types';

// The ticket itself, as its page shows it (the list's TicketRow is the shorter shape a row shows).
type TicketDetail = {
	id: number;
	number: string;
	subject: string;
	// When it was opened. Defaults to none, when Discord did not say.
	openedAt?: string;
	closedAt: string;
	openedByName?: string;
	closedByName?: string;
	// The ticket's message in #ticket-logs, for "Openen in Discord". Defaults to none.
	logMessageUrl?: string;
	// The transcript file, for "Downloaden". Defaults to none.
	transcriptUrl?: string;
};

// One message of the conversation, as Amelia stored it.
export type TicketMessage = {
	discordId: string;
	name: string;
	sentAt: string;
	text: string;
};

// One person in the ticket, with what the dashboard knows about them when they are a member.
export type TicketPerson = {
	discordId: string;
	name: string;
	avatarUrl?: string;
	messageCount: number;
	memberId?: number;
	// "Lid · 1 gele warn", "Yakuza · sloot het ticket", "4 berichten · niet in de server".
	line: string;
};

export type LoadedTicket = {
	ticket: TicketDetail;
	messages: TicketMessage[];
	people: TicketPerson[];
};

// The conversation from the database (JSON), with anything that is not a message left out.
const parseTicketMessages = (json: Json): TicketMessage[] => {
	if (!Array.isArray(json)) {
		return [];
	}

	const messages: TicketMessage[] = [];

	for (const item of json) {
		if (typeof item !== 'object' || item === null || Array.isArray(item)) {
			continue;
		}

		const { discord_id: discordId, name, sent_at: sentAt, text } = item;

		if (typeof discordId === 'string' && typeof name === 'string' && typeof sentAt === 'string' && typeof text === 'string') {
			messages.push({
				discordId,
				name,
				sentAt,
				text,
			});
		}
	}

	return messages;
};

// What the ticket page says under a person's name.
const formatPersonLine = (
	member: { rank: Rank; in_server: boolean; status: StandingTag } | undefined,
	messageCount: number,
	isCloser: boolean,
): string => {
	if (!member) {
		return `${messageCount} berichten · niet in de server`;
	}

	const parts = [RANK_LABELS[member.rank]];

	if (isCloser) {
		parts.push('sloot het ticket');
	} else if (member.status.tone !== 'good') {
		parts.push(member.status.value.toLowerCase());
	}

	if (!member.in_server) {
		parts.push('niet in de server');
	}

	return parts.join(' · ');
};

// Loads the ticket, its people and, for those who are members, their rank and status.
const loadTicket = async (ticketId: number): Promise<LoadedTicket | null> => {
	const supabase = getSupabase();
	const { data: ticket, error } = await supabase
		.from('tickets')
		.select('id, number, subject, opened_at, closed_at, opened_by_name, closed_by_name, closed_by_discord_id, log_message_url, transcript_url, messages, ticket_participants(discord_id, name, avatar_url, message_count)')
		.eq('id', ticketId)
		.maybeSingle();

	if (error) {
		throw error;
	}

	if (!ticket) {
		return null;
	}

	const { ticket_participants: participants, ...row } = ticket;
	const { data: members, error: membersError } = await supabase
		.from('members')
		.select('id, discord_id, rank, in_server, warns!warns_member_id_fkey(colour, counts_until, merged_into, revoked_at), bans!bans_member_id_fkey(lifted_at)')
		.in('discord_id', participants.map((person) => person.discord_id))
		.is('bans.lifted_at', null);

	if (membersError) {
		throw membersError;
	}

	const membersByDiscordId = new Map(members.map((member) => [member.discord_id, member]));
	// The one who closed it first, then the others in the order they wrote most.
	const people = participants
		.toSorted((first, second) => Number(second.discord_id === row.closed_by_discord_id) - Number(first.discord_id === row.closed_by_discord_id)
			|| second.message_count - first.message_count)
		.map((person) => {
			const member = membersByDiscordId.get(person.discord_id);

			return {
				discordId: person.discord_id,
				name: person.name,
				avatarUrl: person.avatar_url ?? undefined,
				messageCount: person.message_count,
				memberId: member?.id,
				line: formatPersonLine(member && {
					rank: member.rank,
					in_server: member.in_server,
					status: getStandingTag(getStanding(member.warns, member.bans.length > 0)),
				}, person.message_count, person.discord_id === row.closed_by_discord_id),
			};
		});

	return {
		ticket: {
			id: row.id,
			number: row.number,
			subject: row.subject,
			openedAt: row.opened_at ?? undefined,
			closedAt: row.closed_at,
			openedByName: row.opened_by_name ?? undefined,
			closedByName: row.closed_by_name ?? undefined,
			logMessageUrl: row.log_message_url ?? undefined,
			transcriptUrl: row.transcript_url ?? undefined,
		},
		messages: parseTicketMessages(row.messages),
		people,
	};
};

// One ticket under the key ['members', 'tickets', id], inside the tickets' key; a warn or ban in "Leden" loads it
// again too, because its people's lines say where they stand.
export const ticketQuery = (ticketId: number) => queryOptions({
	queryKey: ['members', 'tickets', ticketId],
	queryFn: () => loadTicket(ticketId),
});
