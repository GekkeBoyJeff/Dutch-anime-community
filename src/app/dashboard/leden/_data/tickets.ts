// The closed Discord tickets, as "Leden › Tickets" lists them, a member's dossier shows the ones they were in, and a
// ticket's page shows one with its conversation. RLS gives tickets to the moderation ranks only, so for anyone else
// there are none.

import type { QueryData } from '@supabase/supabase-js';
import { queryOptions } from '@tanstack/react-query';

import { RANK_LABELS } from '@/lib/dashboardModules';
import type { Rank } from '@/lib/dashboardModules';
import { STANDING_COLUMNS, getStanding, getStandingTag } from '@/lib/getStanding';
import type { StandingTag } from '@/lib/getStanding';
import { getSupabase } from '@/lib/supabase';
import type { Json } from '@/types/database.types';

import type { TicketRow } from '../_parts/TicketRows';

// The columns a ticket row needs: the ticket, and who was in it. The dossier selects them too.
export const TICKET_ROW_COLUMNS = 'id, number, subject, closed_at, closed_by_name, closed_by_discord_id, ticket_participants(discord_id, name, avatar_url)';

const selectTicketRows = () => getSupabase().from('tickets').select(TICKET_ROW_COLUMNS);

// A ticket as the database gives it with TICKET_ROW_COLUMNS, in the list and inside the dossier's select.
type TicketWithPeople = QueryData<ReturnType<typeof selectTicketRows>>[number];

// The newest tickets the list loads. Searching and the filters work on these in the browser; that is about a year of
// tickets.
const TICKET_LIMIT = 500;

// One ticket as a row of TicketRows, with the face of who closed it, when that person was in it. The list and a
// dossier shape their tickets with it.
export const toTicketRow = (ticket: TicketWithPeople): TicketRow => {
	const closer = ticket.ticket_participants.find((person) => person.discord_id === ticket.closed_by_discord_id);

	return {
		id: ticket.id,
		number: ticket.number,
		subject: ticket.subject,
		closedAt: ticket.closed_at,
		closedByName: ticket.closed_by_name ?? undefined,
		closedByAvatarUrl: closer?.avatar_url ?? undefined,
		people: ticket.ticket_participants.map((person) => ({
			name: person.name,
			avatarUrl: person.avatar_url ?? undefined,
		})),
	};
};

const loadTickets = async (): Promise<TicketRow[]> => {
	const { data } = await selectTicketRows()
		.order('closed_at', { ascending: false })
		.limit(TICKET_LIMIT)
		.throwOnError();

	return data.map(toTicketRow);
};

// The newest tickets, newest first, under ['members', 'tickets'], like everything "Leden" loads under 'members'.
export const ticketsQuery = () => queryOptions({
	queryKey: ['members', 'tickets'],
	queryFn: loadTickets,
});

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
	// The ticket itself, as its page shows it (TicketRow is the shorter shape a row shows).
	ticket: {
		id: number;
		number: string;
		subject: string;
		// When it was opened; missing when Discord did not say.
		openedAt?: string;
		closedAt: string;
		openedByName?: string;
		closedByName?: string;
		// The ticket's message in #ticket-logs, for "Openen in Discord", when there is one.
		logMessageUrl?: string;
		// The transcript file, for "Downloaden", when there is one.
		transcriptUrl?: string;
	};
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

// Loads the ticket, its people and, for those who are members, their rank and status; null when there is no such
// ticket.
const loadTicket = async (ticketId: number): Promise<LoadedTicket | null> => {
	const supabase = getSupabase();
	const { data: ticket } = await supabase
		.from('tickets')
		.select('id, number, subject, opened_at, closed_at, opened_by_name, closed_by_name, closed_by_discord_id, log_message_url, transcript_url, messages, ticket_participants(discord_id, name, avatar_url, message_count)')
		.eq('id', ticketId)
		.maybeSingle()
		.throwOnError();

	if (!ticket) {
		return null;
	}

	const { ticket_participants: participants, ...row } = ticket;
	const { data: members } = await supabase
		.from('members')
		.select(`id, discord_id, rank, in_server, ${STANDING_COLUMNS}`)
		.in('discord_id', participants.map((person) => person.discord_id))
		.is('bans.lifted_at', null)
		.throwOnError();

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

// One ticket with its conversation, for its page and its transcript (&deel=transcript), under ['members', 'tickets',
// id], inside the tickets' key; a warn or ban in "Leden" loads it again too, because its people's lines say where
// they stand.
export const ticketQuery = (ticketId: number) => queryOptions({
	queryKey: ['members', 'tickets', ticketId],
	queryFn: () => loadTicket(ticketId),
});
