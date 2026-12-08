// What: loads the newest closed Discord tickets as rows for TicketRows, as a query; and the columns of such a row
// (TICKET_ROW_COLUMNS) with the function that shapes one ticket selected with them into the row (toTicketRow).
// Why: "Leden › Tickets" lists them, and a member's dossier lists the tickets they were in with the same row, so both
// select and shape a ticket the same way. RLS gives tickets to the moderation ranks only.
// Use: const tickets = useQuery(ticketsQuery()); or .select(`ticket:tickets(${TICKET_ROW_COLUMNS})`) and
// toTicketRow(ticket).

import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';

import type { TicketRow } from '../_parts/TicketRows';

// The columns a ticket row needs: the ticket, and who was in it.
export const TICKET_ROW_COLUMNS = 'id, number, subject, closed_at, closed_by_name, closed_by_discord_id, ticket_participants(discord_id, name, avatar_url)';

// A ticket as the database gives it with TICKET_ROW_COLUMNS. Written out, because toTicketRow takes rows from two
// selects; the client checks each of them against it.
type TicketWithPeople = {
	id: number;
	number: string;
	subject: string;
	closed_at: string;
	closed_by_name: string | null;
	closed_by_discord_id: string | null;
	ticket_participants: {
		discord_id: string;
		name: string;
		avatar_url: string | null;
	}[];
};

// The newest tickets the page loads. Searching and the filters work on these in the browser; that is about a year
// of tickets.
const TICKET_LIMIT = 500;

// One ticket as a row, with the face of who closed it, when that person was in it.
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
	const { data, error } = await getSupabase()
		.from('tickets')
		.select(TICKET_ROW_COLUMNS)
		.order('closed_at', { ascending: false })
		.limit(TICKET_LIMIT);

	if (error) {
		throw error;
	}

	return data.map(toTicketRow);
};

// The tickets under the key ['members', 'tickets'], like everything "Leden" loads under 'members'; one ticket sits
// inside it (ticketQuery).
export const ticketsQuery = () => queryOptions({
	queryKey: ['members', 'tickets'],
	queryFn: loadTickets,
});
