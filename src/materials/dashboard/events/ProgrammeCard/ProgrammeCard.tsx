// ProgrammeCard is the programme of an event: per part its time, what happens, a line under it and who hosts it; for a
// con under a heading per day, with the parts that are for the staff only. Members read it on the event's page; the
// event team adds parts with a host from the community, changes (ProgrammeItemDialog), moves and removes them.

import { useState } from 'react';

import type { ConEditionDay } from '@/data/events/conEdition';
import { useMoveProgrammeItem, useRemoveProgrammeItem } from '@/data/events/programme';
import { animateListRows } from '@/lib/animateListRows';
import { formatDayTitle, formatTimeOfDay } from '@/lib/formatDates';
import Card from '@/materials/components/Card/Card';
import Menu from '@/materials/components/Menu/Menu';
import ProgrammeItemDialog, { EVERY_DAY } from '@/materials/dashboard/events/ProgrammeItemDialog/ProgrammeItemDialog';
import type { Tables } from '@/types/database.types';

export type ProgrammeCardProps = {
	// The event the programme belongs to.
	eventId: number;
	// The parts, in the order they happen.
	items: Tables<'programme_items'>[];
	// The days of a con, each with its own part of the programme. Defaults to none: an event that is no con.
	days?: ConEditionDay[];
	// The names of the hosts, by member id (from event_people).
	hostNames: Map<number, string>;
	// Shows "Onderdeel toevoegen" and the ⋯ menu on each part. Defaults to false: the programme as visitors read it.
	isEditable?: boolean;
};

// The parts under one heading: a day of a con, or every part of another event, which has no heading.
type ProgrammeGroup = {
	label?: string;
	items: Tables<'programme_items'>[];
};

// The programme of a con per day, with the parts that are on every day first; of another event as one group. A day
// without parts is left out.
const groupByDay = (items: Tables<'programme_items'>[], days: ConEditionDay[]): ProgrammeGroup[] => {
	if (days.length === 0) {
		return [{ items }];
	}

	const groups: ProgrammeGroup[] = [
		{
			label: EVERY_DAY,
			items: items.filter((item) => item.day === null),
		},
		...days.map((day) => ({
			label: formatDayTitle(day),
			items: items.filter((item) => item.day === day.day),
		})),
	];

	return groups.filter((group) => group.items.length > 0);
};

type ProgrammeListProps = {
	// The parts of one group, in the order they happen.
	items: Tables<'programme_items'>[];
	// The names of the hosts, by member id.
	hostNames: Map<number, string>;
	// Shows the ⋯ menu on each part.
	isEditable: boolean;
	// Called by "Aanpassen" with the part.
	onEdit: (item: Tables<'programme_items'>) => void;
	// Called by "Eerder" and "Later" with the part and the neighbour it swaps places with.
	onMove: (item: Tables<'programme_items'>, other: Tables<'programme_items'>) => void;
	// Called by "Verwijderen" with the part.
	onRemove: (item: Tables<'programme_items'>) => void;
};

// The parts as rows: the time, what happens and the line under it, and for the event team the ⋯ menu.
const ProgrammeList = ({
	items,
	hostNames,
	isEditable,
	onEdit,
	onMove,
	onRemove,
}: ProgrammeListProps) => (
	<ul
		ref={animateListRows}
		className="programme-card-list"
	>
		{items.map((item, index) => {
			const host = item.host_member_id ? hostNames.get(item.host_member_id) : undefined;
			const sub = [item.note, item.is_staff_only && 'alleen de staff', host && `Host: ${host}`].filter(Boolean).join(' · ');
			const previous = items[index - 1];
			const next = items[index + 1];

			return (
				<li
					key={item.id}
					className="programme-card-row"
				>
					<span className="programme-card-time">{formatTimeOfDay(item.starts_at)}</span>
					<span className="programme-card-text">
						<span className="programme-card-title">{item.title}</span>
						{sub && <span className="programme-card-sub">{sub}</span>}
					</span>
					{isEditable && (
						<Menu
							triggerLabel={`Acties voor ${item.title}`}
							items={[
								{
									label: 'Aanpassen',
									icon: 'edit',
									onClick: () => onEdit(item),
								},
								{
									label: 'Eerder',
									icon: 'arrow-up',
									disabled: !previous,
									onClick: () => previous && onMove(item, previous),
								},
								{
									label: 'Later',
									icon: 'arrow-down',
									disabled: !next,
									onClick: () => next && onMove(item, next),
								},
								{
									label: 'Verwijderen',
									icon: 'trash',
									isDanger: true,
									onClick: () => onRemove(item),
								},
							]}
						/>
					)}
				</li>
			);
		})}
	</ul>
);

const ProgrammeCard = ({
	eventId,
	items,
	days = [],
	hostNames,
	isEditable = false,
}: ProgrammeCardProps) => {
	// The part in the dialog: one to change, or 'new'. Undefined while it is closed.
	const [editing, setEditing] = useState<Tables<'programme_items'> | 'new'>();
	const moveItem = useMoveProgrammeItem();
	const removeItem = useRemoveProgrammeItem();

	return (
		<Card
			variant="outline"
			title="Programma"
			action={isEditable
				? {
					value: 'Onderdeel toevoegen',
					icon: 'plus',
					onClick: () => setEditing('new'),
				}
				: undefined}
			className="programme-card"
		>
			{items.length === 0 && <p className="body is-small">Nog geen programma.</p>}

			{items.length > 0 && groupByDay(items, days).map((group) => (
				<section key={group.label ?? 'all'}>
					{group.label && <h3 className="body is-small programme-card-day">{group.label}</h3>}
					<ProgrammeList
						items={group.items}
						hostNames={hostNames}
						isEditable={isEditable}
						onEdit={setEditing}
						onMove={(item, other) => moveItem.mutate({
							item,
							other,
						})}
						onRemove={(item) => removeItem.mutate(item)}
					/>
				</section>
			))}

			{editing && (
				<ProgrammeItemDialog
					eventId={eventId}
					item={editing === 'new' ? undefined : editing}
					days={days}
					hostNames={hostNames}
					onClose={() => setEditing(undefined)}
				/>
			)}
		</Card>
	);
};

export default ProgrammeCard;
