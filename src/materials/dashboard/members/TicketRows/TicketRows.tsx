// TicketRows is the closed Discord tickets as a DataTable, under "Leden › Tickets" and in a member's dossier: the number
// and what it was about, the faces of who was in it, and when and by whom it was closed. The number links to the ticket.

import { formatWhen } from '@/lib/formatDates';
import DataTable from '@/materials/dashboard/DataTable/DataTable';
import type { DataTableItem } from '@/materials/dashboard/DataTable/DataTable';

// One closed ticket in a list, with the people who were in it.
export type TicketRow = {
	// A key that stays the same for this ticket; the address of its page holds it.
	id: number;
	// Its number from Discord: "ticket-0418".
	number: string;
	// What it was about: "Spoilers in #algemeen".
	subject: string;
	// When it was closed, as stored; the table writes it as "Vandaag 09:07" or "5 mrt".
	closedAt: string;
	// Who closed it. Defaults to none: the column "Gesloten door" then stays empty.
	closedByName?: string;
	// The photo of who closed it. Defaults to none: Amelia shows.
	closedByAvatarUrl?: string;
	// Who was in it, with their photo when there is one; the first three show as faces.
	people: {
		name: string;
		avatarUrl?: string;
	}[];
};

export type TicketRowsProps = {
	// The tickets, newest first.
	items: TicketRow[];
};

// How many faces show in the column "Mensen".
const FACE_COUNT = 3;

// The address of one ticket's page.
export const buildTicketUrl = (id: number): string => `/dashboard/leden/tickets/ticket/?id=${id}`;

// On a phone a ticket is one row with the faces at the end, and when it closed after its subject.
const TicketRows = ({ items }: TicketRowsProps) => (
	<DataTable
		columns={[
			{
				heading: 'Ticket',
			},
			{
				heading: 'Mensen',
			},
			{
				heading: 'Gesloten',
				isDetail: true,
			},
			{
				heading: 'Gesloten door',
				isDetail: true,
			},
		]}
		items={items.map((ticket): DataTableItem => ({
			id: ticket.id,
			cells: [
				{
					kind: 'title',
					value: ticket.number,
					url: buildTicketUrl(ticket.id),
					sub: ticket.subject,
					summary: `${ticket.subject} · ${formatWhen(ticket.closedAt, 'dayTime')}`,
					icon: 'file',
				},
				{
					kind: 'faces',
					items: ticket.people.slice(0, FACE_COUNT).map((person) => ({
						src: person.avatarUrl,
						alt: person.name,
					})),
				},
				{
					kind: 'text',
					value: formatWhen(ticket.closedAt, 'dayTime'),
				},
				ticket.closedByName
					? {
						kind: 'person',
						name: ticket.closedByName,
						avatar: {
							src: ticket.closedByAvatarUrl,
						},
					}
					: undefined,
			],
		}))}
	/>
);

export default TicketRows;
