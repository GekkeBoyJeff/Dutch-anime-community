import { formatWhen } from '@/lib/formatWhen';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';

// The closed Discord tickets as a table, under "Leden › Tickets" and in a member's dossier: the number and what it was
// about, the faces of who was in it, and when and by whom it was closed. The number links to the ticket.

// One closed ticket in a list, with the people who were in it.
export type TicketRow = {
	id: number;
	number: string;
	subject: string;
	closedAt: string;
	closedByName?: string;
	closedByAvatarUrl?: string;
	people: {
		name: string;
		avatarUrl?: string;
	}[];
};

type TicketRowsProps = {
	// The tickets, newest first.
	items: TicketRow[];
};

// How many faces show in the column "Mensen".
const FACE_COUNT = 3;

// The address of one ticket's page.
export const buildTicketUrl = (id: number): string => `/dashboard/leden/tickets/ticket/?id=${id}`;

// On a phone a ticket is one row with the faces on the right, and when it closed after its subject, cut off with "…"
// when it does not fit.
const TicketRows = ({ items }: TicketRowsProps) => (
	<table className="leden-table">
		<thead>
			<tr>
				<th scope="col">Ticket</th>
				<th scope="col">Mensen</th>
				<th
					scope="col"
					className="leden-table-detail"
				>
					Gesloten
				</th>
				<th
					scope="col"
					className="leden-table-detail"
				>
					Gesloten door
				</th>
				<th scope="col">
					<VisuallyHidden value="Openen" />
				</th>
			</tr>
		</thead>
		<tbody>
			{items.map((ticket) => (
				<tr key={ticket.id}>
					<td className="leden-main">
						<span className="leden-person">
							<span
								className="leden-ticket-icon"
								aria-hidden="true"
							>
								<Icon name="file" />
							</span>
							<span className="leden-person-text">
								<Interactive
									url={buildTicketUrl(ticket.id)}
									value={ticket.number}
								/>
								<span className="leden-person-sub">
									{ticket.subject}
									<span className="leden-person-closed-at">{` · ${formatWhen(ticket.closedAt)}`}</span>
								</span>
							</span>
						</span>
					</td>
					<td className="leden-side">
						<span className="leden-faces">
							{ticket.people.slice(0, FACE_COUNT).map((person) => (
								<Avatar
									key={person.name}
									src={person.avatarUrl}
									alt={person.name}
									size={32}
								/>
							))}
						</span>
					</td>
					<td className="leden-table-detail">{formatWhen(ticket.closedAt)}</td>
					<td className="leden-table-detail">
						{ticket.closedByName && (
							<span className="leden-person">
								<Avatar
									src={ticket.closedByAvatarUrl}
									size={32}
								/>
								<span className="leden-person-name">{ticket.closedByName}</span>
							</span>
						)}
					</td>
					<td className="leden-chevron">
						<Icon name="chevron-right" />
					</td>
				</tr>
			))}
		</tbody>
	</table>
);

export default TicketRows;
