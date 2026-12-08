'use client';

// 'use client' makes this component also run in the browser: "Exporteren" makes the csv file there.

import { RANK_LABELS } from '@/lib/dashboardModules';
import type { Rank } from '@/lib/dashboardModules';
import { formatCsvCell } from '@/lib/formatCsvCell';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Tag from '@/materials/basics/Tag/Tag';
import Card from '@/materials/components/Card/Card';
import DataTable from '@/materials/dashboard/DataTable/DataTable';
import type { DataTableItem } from '@/materials/dashboard/DataTable/DataTable';
import type { Database } from '@/types/database.types';

// The "Aanmeldingen" tab of an event, for the event team: who comes (name, rank, since when), the waiting list in
// order, and an export as a csv file.

type SignupStatus = Database['public']['Enums']['signup_status'];

// One person on the list, with what event_people gives about them.
export type SignupPerson = {
	memberId: number;
	name: string;
	avatarUrl?: string;
	rank?: Rank;
	status: SignupStatus;
	// When they signed up.
	since: string;
};

type SignupListProps = {
	// The name of the event, for the export's file name.
	eventName: string;
	// The number of spots, or null when there is no limit.
	limit: number | null;
	// Everyone on the list, in the order they signed up.
	items: SignupPerson[];
};

const DAY_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'short',
});

// Where someone stands, as the csv says it.
const STATUS_LABELS: Record<SignupStatus, string> = {
	signed_up: 'Aangemeld',
	offered: 'Plek aangeboden',
	waitlist: 'Wachtlijst',
};

// Downloads the list as a csv file, made in the browser: name, rank, since and whether they have a spot or wait.
const downloadCsv = (eventName: string, people: SignupPerson[]) => {
	const rows = [['Naam', 'Rang', 'Sinds', 'Status']];

	for (const person of people) {
		rows.push([
			person.name,
			person.rank ? RANK_LABELS[person.rank] : '',
			new Date(person.since).toLocaleDateString('nl-NL'),
			STATUS_LABELS[person.status],
		]);
	}

	const text = rows.map((row) => row.map(formatCsvCell).join(',')).join('\r\n');
	const link = document.createElement('a');

	link.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
	link.download = `aanmeldingen ${eventName}.csv`;
	link.click();
	URL.revokeObjectURL(link.href);
};

// A free spot is offered to the first who waits, who gets 24 hours to take it; while it is offered they stand at the
// top of the waiting list.
const SignupList = ({
	eventName,
	limit,
	items,
}: SignupListProps) => {
	const signedUp = items.filter((person) => person.status === 'signed_up');
	const offered = items.filter((person) => person.status === 'offered');
	const waiting = items.filter((person) => person.status === 'waitlist');
	const countLabel = limit === null ? `${signedUp.length}` : `${signedUp.length} van ${limit}`;

	return (
		<Columns>
			<Column
				span={{
					default: 12,
					desktop: 8,
				}}
			>
				<Card
					variant="outline"
					title={`Aangemeld · ${countLabel}`}
					action={{
						value: 'Exporteren',
						icon: 'download',
						disabled: items.length === 0,
						onClick: () => downloadCsv(eventName, items),
					}}
				>
					{signedUp.length === 0 && <p className="body is-small">Nog niemand aangemeld.</p>}

					{signedUp.length > 0 && (
						<DataTable
							columns={[
								{
									heading: 'Wie',
								},
								{
									heading: 'Rang',
									isDetail: true,
								},
								{
									heading: 'Sinds',
								},
							]}
							items={signedUp.map((person): DataTableItem => ({
								id: person.memberId,
								cells: [
									{
										kind: 'person',
										name: person.name,
										avatar: {
											src: person.avatarUrl,
										},
									},
									{
										kind: 'text',
										value: person.rank ? RANK_LABELS[person.rank] : '',
									},
									{
										kind: 'text',
										value: DAY_FORMAT.format(new Date(person.since)).replace('.', ''),
									},
								],
							}))}
						/>
					)}
				</Card>
			</Column>

			<Column
				span={{
					default: 12,
					desktop: 4,
				}}
			>
				<Card
					variant="outline"
					title="Wachtlijst"
				>
					{waiting.length === 0 && offered.length === 0 && <p className="body is-small">Niemand wacht.</p>}

					{(waiting.length > 0 || offered.length > 0) && (
						<>
							<ul className="event-waitlist">
								{offered.map((person) => (
									<li
										key={person.memberId}
										className="event-waitlist-item"
									>
										<Avatar
											src={person.avatarUrl}
											size={32}
										/>
										<span className="event-waitlist-name">{person.name}</span>
										<Tag
											value="Plek aangeboden"
											tone="good"
											isPill
										/>
									</li>
								))}
								{waiting.map((person, index) => (
									<li
										key={person.memberId}
										className="event-waitlist-item"
									>
										<Avatar
											src={person.avatarUrl}
											size={32}
										/>
										<span className="event-waitlist-name">{person.name}</span>
										<Tag
											value={`Plek ${index + 1}`}
											tone="yellow"
											isPill
										/>
									</li>
								))}
							</ul>
							{waiting[0] && (
								<p className="body is-small">{`Komt er een plek vrij, dan krijgt ${waiting[0].name} 24 uur om hem te nemen.`}</p>
							)}
						</>
					)}
				</Card>
			</Column>
		</Columns>
	);
};

export default SignupList;
