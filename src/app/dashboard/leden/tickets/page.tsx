'use client';

// 'use client' makes this page also run in the browser: it loads the tickets there, with the signed-in member's
// session.

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { getSupabase } from '@/lib/supabase';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import EmptyState from '@/materials/dashboard/EmptyState/EmptyState';
import Hint from '@/materials/dashboard/Hint/Hint';
import InlineError from '@/materials/dashboard/InlineError/InlineError';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import TextInput from '@/materials/forms/TextInput/TextInput';

import { getStartOfWeek } from '../../getStartOfWeek';
import type { TicketRow } from '../TicketRows';
import TicketRows from '../TicketRows';

import '../leden.scss';

// "Leden › Tickets", at /dashboard/leden/tickets/: the closed Discord tickets, for the moderation ranks only (RLS gives
// them to nobody else). Ticket Tool closes a ticket in Discord, and Amelia reads #ticket-logs and puts it here with
// who was in it, so a ticket is never made here.

type TicketFilter = 'week' | 'all';

// The newest tickets the page loads. Searching and the filters work on these in the browser; that is about a year
// of tickets.
const TICKET_LIMIT = 500;

const loadTickets = async (): Promise<TicketRow[]> => {
	const { data, error } = await getSupabase()
		.from('tickets')
		.select('id, number, subject, closed_at, closed_by_name, closed_by_discord_id, ticket_participants(discord_id, name, avatar_url)')
		.order('closed_at', { ascending: false })
		.limit(TICKET_LIMIT);

	if (error) {
		throw error;
	}

	return data.map((ticket) => {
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
	});
};

const TicketsPage = () => {
	const pathname = usePathname();
	const { modules, ownModule } = useDashboard();
	const [tickets, setTickets] = useState<TicketRow[]>();
	const [hasFailed, setHasFailed] = useState(false);
	const [filter, setFilter] = useState<TicketFilter>('week');
	const [query, setQuery] = useState('');

	const showTickets = useCallback(() => {
		loadTickets()
			.then(setTickets)
			.catch(() => setHasFailed(true));
	}, []);

	useEffect(() => {
		showTickets();
	}, [showTickets]);

	const all = tickets ?? [];
	const weekStart = getStartOfWeek(new Date());
	const thisWeek = all.filter((ticket) => new Date(ticket.closedAt) >= weekStart);
	const search = query.trim().toLowerCase();
	const visibleTickets = (filter === 'week' ? thisWeek : all).filter((ticket) => !search
		|| `${ticket.number} ${ticket.subject} ${ticket.people.map((person) => person.name).join(' ')}`.toLowerCase().includes(search));

	return (
		<>
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={pathname}
			/>

			<div className="leden-filters">
				<TextInput
					type="search"
					size="small"
					icon="search"
					placeholder="Zoek op naam of onderwerp"
					aria-label="Zoek een ticket op naam of onderwerp"
					value={query}
					onChange={(change) => setQuery(change.target.value)}
					className="leden-search"
				/>
				<SegmentedControl
					items={[
						{
							value: 'week',
							label: 'Deze week',
							count: tickets ? thisWeek.length : undefined,
						},
						{
							value: 'all',
							label: 'Alles',
							count: tickets ? all.length : undefined,
						},
					]}
					value={filter}
					ariaLabel="Welke tickets"
					onValueChange={setFilter}
				/>
			</div>

			{hasFailed && (
				<InlineError
					text="De tickets zijn niet geladen."
					onRetry={() => {
						setHasFailed(false);
						showTickets();
					}}
				/>
			)}

			{tickets && visibleTickets.length === 0 && (
				<EmptyState
					amelia="peeking"
					text={search ? `Geen ticket gevonden voor "${query.trim()}".` : 'Deze week is er nog geen ticket gesloten.'}
				/>
			)}

			{visibleTickets.length > 0 && <TicketRows items={visibleTickets} />}

			<Hint
				icon="discord"
				text="Amelia zet ze hier zodra Ticket Tool een ticket sluit in Discord. Een ticket maak je dus niet hier."
			/>
		</>
	);
};

export default TicketsPage;
