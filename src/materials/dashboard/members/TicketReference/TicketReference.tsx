// TicketReference is the ticket a warn or a ban is about, at the top of its dialog: an icon, "Bij ticket-0418", and
// under it what the ticket was about and the day it closed.

import type { DossierTicket } from '@/data/members/dossier';
import { formatWhen } from '@/lib/formatDates';
import Icon from '@/materials/basics/Icon/Icon';

export type TicketReferenceProps = {
	// The ticket: its number, what it was about and when it closed.
	ticket: DossierTicket;
};

const TicketReference = ({
	ticket,
}: TicketReferenceProps) => (
	<div className="ticket-reference">
		<span
			className="ticket-reference-icon"
			aria-hidden="true"
		>
			<Icon name="file" />
		</span>
		<span className="ticket-reference-text">
			<span className="ticket-reference-name">{`Bij ${ticket.number}`}</span>
			<span className="ticket-reference-sub">{`${ticket.subject} · ${formatWhen(ticket.closedAt, 'day').toLowerCase()}`}</span>
		</span>
	</div>
);

export default TicketReference;
