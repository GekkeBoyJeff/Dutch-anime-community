import { downloadCsv } from '@/lib/downloadCsv';
import { formatDate } from '@/lib/formatDates';
import { RANK_LABELS } from '@/lib/ranksAndRoles';
import type { Rank } from '@/lib/ranksAndRoles';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import ListItem from '@/materials/components/ListItem/ListItem';
import type { KeyedListItem } from '@/materials/components/ListItem/ListItem';
import DataTable from '@/materials/dashboard/DataTable/DataTable';
import type { DataTableItem } from '@/materials/dashboard/DataTable/DataTable';
import type { Enums } from '@/types/database.types';

// One person on the list, with what event_people gives about them.
export type SignupPerson = {
	// The sign-up's own id, also for a sign-up whose member is gone.
	id: number;
	// Their name as the dashboard shows it, or "Verwijderd lid".
	name: string;
	// Their Discord photo. Defaults to none: Amelia shows.
	avatarUrl?: string;
	// Their rank. Defaults to none, for a member who left.
	rank?: Rank;
	// Where they stand: a spot, a spot offered, or the waiting list.
	status: Enums<'signup_status'>;
	// When they signed up.
	since: string;
};

export type SignupListProps = {
	// The name of the event, for the export's file name.
	eventName: string;
	// The number of spots, or null when there is no limit.
	limit: number | null;
	// Everyone on the list, in the order they signed up.
	items: SignupPerson[];
};

// Where someone stands, as the csv says it.
const STATUS_LABELS: Record<Enums<'signup_status'>, string> = {
	signed_up: 'Aangemeld',
	offered: 'Plek aangeboden',
	waitlist: 'Wachtlijst',
};

// Downloads the list as a csv file, made in the browser: name, rank, since and whether they have a spot or wait.
const downloadSignupList = (eventName: string, people: SignupPerson[]) => {
	const rows = [['Naam', 'Rang', 'Sinds', 'Status']];

	for (const person of people) {
		rows.push([
			person.name,
			person.rank ? RANK_LABELS[person.rank] : '',
			formatDate(person.since, 'numericDay'),
			STATUS_LABELS[person.status],
		]);
	}

	downloadCsv(rows, `aanmeldingen ${eventName}.csv`);
};

type WaitingListCardProps = {
	// Who was offered a free spot, in the order it was offered.
	offered: SignupPerson[];
	// Who waits, in order.
	waiting: SignupPerson[];
};

// "Wachtlijst": first who was offered a free spot, then who waits, each with their place, and who gets the next spot.
// A free spot is offered to the first who waits, who gets 24 hours to take it; while it is offered they stand at the
// top of the waiting list.
const WaitingListCard = ({
	offered,
	waiting,
}: WaitingListCardProps) => {
	const offeredPeople: KeyedListItem[] = offered.map((person) => ({
		key: String(person.id),
		avatar: { src: person.avatarUrl },
		title: person.name,
		tag: {
			value: 'Plek aangeboden',
			tone: 'good',
			isPill: true,
		},
	}));
	const waitingPeople: KeyedListItem[] = waiting.map((person, index) => ({
		key: String(person.id),
		avatar: { src: person.avatarUrl },
		title: person.name,
		tag: {
			value: `Plek ${index + 1}`,
			tone: 'yellow',
			isPill: true,
		},
	}));

	return (
		<Card
			variant="outline"
			title="Wachtlijst"
		>
			{waiting.length === 0 && offered.length === 0 && <p className="body is-small">Niemand wacht.</p>}

			{(waiting.length > 0 || offered.length > 0) && (
				<>
					<ul>
						{[...offeredPeople, ...waitingPeople].map(({ key, ...item }) => (
							<ListItem
								key={key}
								{...item}
							/>
						))}
					</ul>
					{waiting[0] && (
						<p className="body is-small">{`Komt er een plek vrij, dan krijgt ${waiting[0].name} 24 uur om hem te nemen.`}</p>
					)}
				</>
			)}
		</Card>
	);
};

/**
 * SignupList is the "Aanmeldingen" tab of an event, for the event team: who comes (name, rank, since when), the waiting
 * list in order, and an export as a csv file.
 */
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
						onClick: () => downloadSignupList(eventName, items),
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
								id: person.id,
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
										value: formatDate(person.since, 'shortDay'),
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
				<WaitingListCard
					offered={offered}
					waiting={waiting}
				/>
			</Column>
		</Columns>
	);
};

export default SignupList;
