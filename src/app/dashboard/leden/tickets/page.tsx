'use client';

// 'use client' makes this page also run in the browser: it loads the tickets there, with the signed-in member's
// session.

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { getStartOfWeek } from '@/lib/getStartOfWeek';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import Hint from '@/materials/dashboard/Hint/Hint';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import TextInput from '@/materials/forms/TextInput/TextInput';

import { ticketsQuery } from '../_data/loadTickets';
import TicketRows from '../_parts/TicketRows';

import '../members.scss';

// "Leden › Tickets", at /dashboard/leden/tickets/: the closed Discord tickets, for the moderation ranks only (RLS gives
// them to nobody else). Ticket Tool closes a ticket in Discord, and Amelia reads #ticket-logs and puts it here with
// who was in it, so a ticket is never made here.

type TicketFilter = 'week' | 'all';

// The hint below the list also shows while the tickets load or when they did not load, so it stands after the frame.
const TicketsPage = () => {
	const tickets = useQuery(ticketsQuery());
	const [filter, setFilter] = useState<TicketFilter>('week');
	const [query, setQuery] = useState('');

	return (
		<>
			<DashboardPage
				query={tickets}
				failedText="De tickets zijn niet geladen."
			>
				{(all) => {
					const weekStart = getStartOfWeek(new Date());
					const thisWeek = all.filter((ticket) => new Date(ticket.closedAt) >= weekStart);
					const search = query.trim().toLowerCase();
					const visibleTickets = (filter === 'week' ? thisWeek : all).filter((ticket) => !search
						|| `${ticket.number} ${ticket.subject} ${ticket.people.map((person) => person.name).join(' ')}`.toLowerCase().includes(search));

					return (
						<>
							<div className="members-filters">
								<TextInput
									type="search"
									size="small"
									icon="search"
									placeholder="Zoek op naam of onderwerp"
									aria-label="Zoek een ticket op naam of onderwerp"
									value={query}
									onChange={(change) => setQuery(change.target.value)}
								/>
								<SegmentedControl
									items={[
										{
											value: 'week',
											label: 'Deze week',
											count: thisWeek.length,
										},
										{
											value: 'all',
											label: 'Alles',
											count: all.length,
										},
									]}
									value={filter}
									ariaLabel="Welke tickets"
									onValueChange={setFilter}
								/>
							</div>

							{visibleTickets.length === 0 && (
								<EmptyState
									amelia="peeking"
									text={search ? `Geen ticket gevonden voor "${query.trim()}".` : 'Deze week is er nog geen ticket gesloten.'}
								/>
							)}

							{visibleTickets.length > 0 && <TicketRows items={visibleTickets} />}
						</>
					);
				}}
			</DashboardPage>

			<Hint
				icon="discord"
				text="Amelia zet ze hier zodra Ticket Tool een ticket sluit in Discord. Een ticket maak je dus niet hier."
			/>
		</>
	);
};

export default TicketsPage;
