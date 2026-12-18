// StaffTab is the "Staff" tab of a con, for the event team: who helps and what they do each day, in words (never a bar
// per hour), with filters and a search. Here the team adds a member (who then picks their own blocks) or someone without
// an account as just a name (the team plans them in), and takes someone off the staff.

import { useState } from 'react';

import { classNames } from '@/lib/classNames';
import { RANK_LABELS } from '@/lib/dashboardModules';
import { formatDate } from '@/lib/formatDates';
import { formatHours } from '@/lib/formatHours';
import { matchesSearch } from '@/lib/matchesSearch';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Tag from '@/materials/basics/Tag/Tag';
import Menu from '@/materials/components/Menu/Menu';
import Modal from '@/materials/components/Modal/Modal';
import FilterBar from '@/materials/dashboard/FilterBar/FilterBar';
import type { SegmentedControlItem } from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import AddStaffDialog from '@/modules/events/components/AddStaffDialog/AddStaffDialog';
import type { ConEditionStaff, LoadedConEdition } from '@/modules/events/data/conEdition';
import { useAddStaff, useRemoveStaff } from '@/modules/events/data/staff';
import type { StaffDay } from '@/modules/events/lib/calculateRoster';
import { buildStaffDay } from '@/modules/events/lib/calculateRoster';
import { formatBlockCount } from '@/modules/events/lib/formatBlockCount';
import { formatDayTitle } from '@/modules/events/lib/formatDayTitle';

export type StaffTabProps = {
	// The con with its staff and roster.
	edition: LoadedConEdition;
};

// The filters above the list.
type StaffFilter = 'all' | 'noBlocks' | 'oneDay' | 'noAccount';

// One person of the staff with what they do over the con.
type StaffRowData = {
	// The person.
	person: ConEditionStaff;
	// What they do each day, in the order of the con's days.
	perDay: StaffDay[];
	// Their minutes on the stand over the con.
	minutes: number;
	// How many blocks they have over the con.
	blockCount: number;
	// The one day they can come on ("Alleen zaterdag"), when every other day they said no. Defaults to none.
	onlyDay?: string;
	// Whether they were just added: no blocks yet and no answer about any day.
	isNew: boolean;
};

// The day someone can only come on, when every other day they said "Kan niet" ("Alleen zaterdag").
const findOnlyDay = (edition: LoadedConEdition, person: ConEditionStaff): string | undefined => {
	const comingDays = edition.days.filter((day) => edition.canCome.get(`${person.id}:${day.id}`) !== false);
	const isOff = (dayId: number) => edition.canCome.get(`${person.id}:${dayId}`) === false;
	const offCount = edition.days.filter((day) => isOff(day.id)).length;

	const [onlyDay] = comingDays;

	if (onlyDay && edition.days.length > 1 && comingDays.length === 1 && offCount === edition.days.length - 1) {
		return `Alleen ${formatDate(onlyDay.date, 'weekday')}`;
	}

	return undefined;
};

// Who someone is under their name: their rank, or that they have no account.
const formatStaffSub = (person: ConEditionStaff, isNew: boolean): string => {
	if (!person.rank) {
		return 'Geen account · het event-team deelt in';
	}

	return isNew ? `${RANK_LABELS[person.rank]} · net toegevoegd` : RANK_LABELS[person.rank];
};

// Every person of the staff with their days, hours and blocks.
const buildStaffRows = (edition: LoadedConEdition): StaffRowData[] => edition.staff.map((person) => {
	const perDay = edition.days.map((day) => buildStaffDay(edition, person.id, day));
	let minutes = 0;
	let blockCount = 0;

	for (const day of perDay) {
		minutes += day.minutes;
		blockCount += day.blocks.length;
	}

	const hasAnswered = edition.days.some((day) => edition.canCome.has(`${person.id}:${day.id}`));

	return {
		person,
		perDay,
		minutes,
		blockCount,
		onlyDay: findOnlyDay(edition, person),
		isNew: blockCount === 0 && !hasAnswered,
	};
});

// Whether a row passes a filter.
const matchesStaffFilter = (row: StaffRowData, filter: StaffFilter): boolean => {
	if (filter === 'noBlocks') {
		return row.blockCount === 0;
	}

	if (filter === 'oneDay') {
		return row.onlyDay !== undefined;
	}

	if (filter === 'noAccount') {
		return row.person.memberId === undefined;
	}

	return true;
};

// The filters above the list, each with how many it holds.
const buildStaffFilters = (rows: StaffRowData[]): SegmentedControlItem<StaffFilter>[] => [
	{
		value: 'all',
		label: 'Iedereen',
		count: rows.length,
	},
	{
		value: 'noBlocks',
		label: 'Zonder blokken',
		count: rows.filter((row) => matchesStaffFilter(row, 'noBlocks')).length,
	},
	{
		value: 'oneDay',
		label: 'Eén dag',
		count: rows.filter((row) => matchesStaffFilter(row, 'oneDay')).length,
	},
	{
		value: 'noAccount',
		label: 'Zonder account',
		count: rows.filter((row) => matchesStaffFilter(row, 'noAccount')).length,
	},
];

type StaffListProps = {
	// The con, for its days.
	edition: LoadedConEdition;
	// The people to list, after the filter and the search.
	items: StaffRowData[];
	// Called by "Uit de staff" with the person.
	onRemove: (person: ConEditionStaff) => void;
};

// The staff as rows under a head row (from a desktop up): who, what they do each day, their hours, and the ⋯ menu.
const StaffList = ({
	edition,
	items,
	onRemove,
}: StaffListProps) => (
	<ul className="staff-tab-list">
		<li
			className="staff-tab-row is-head"
			aria-hidden="true"
		>
			<span className="staff-tab-who">Wie</span>
			{edition.days.map((day) => (
				<span
					key={day.id}
					className="staff-tab-day"
				>
					{formatDayTitle(day)}
				</span>
			))}
			<span className="staff-tab-total">Samen</span>
			<span className="staff-tab-menu" />
		</li>
		{items.map((row) => (
			<li
				key={row.person.id}
				className="staff-tab-row"
			>
				<span className="staff-tab-who">
					<Avatar
						src={row.person.avatarUrl}
						size={32}
					/>
					<span className="staff-tab-name">
						<span className="body is-small staff-tab-title">{row.person.name}</span>
						<span className="body is-caption staff-tab-sub">{formatStaffSub(row.person, row.isNew)}</span>
					</span>
					{row.onlyDay && (
						<Tag
							value={row.onlyDay}
							tone="yellow"
							isPill
						/>
					)}
				</span>
				{edition.days.map((day, index) => {
					const perDay = row.perDay[index] ?? buildStaffDay(edition, row.person.id, day);

					return (
						<span
							key={day.id}
							className="staff-tab-day"
						>
							<span className="staff-tab-day-label body is-caption">{formatDate(day.date, 'shortWeekday')}</span>
							<span className="staff-tab-day-text">
								<span className={classNames('body is-small staff-tab-day-value', perDay.blocks.length === 0 && 'is-secondary')}>{perDay.text}</span>
								{perDay.blocks.length > 0 && <span className="body is-caption staff-tab-day-count">{formatBlockCount(perDay.blocks.length)}</span>}
							</span>
						</span>
					);
				})}
				<span className="staff-tab-total">
					{row.isNew && (
						<Tag
							value="Nieuw"
							tone="purple"
							isPill
						/>
					)}
					{!row.isNew && <strong className="body is-small">{formatHours(row.minutes)}</strong>}
				</span>
				<Menu
					items={[
						{
							label: 'Uit de staff',
							icon: 'trash',
							isDanger: true,
							onClick: () => onRemove(row.person),
						},
					]}
					triggerLabel={`Acties voor ${row.person.name}`}
				/>
			</li>
		))}
	</ul>
);

const StaffTab = ({ edition }: StaffTabProps) => {
	const { loaded, settings, staff } = edition;
	const addStaff = useAddStaff();
	const removeStaff = useRemoveStaff();
	const [filter, setFilter] = useState<StaffFilter>('all');
	const [search, setSearch] = useState('');
	const [isAddOpen, setIsAddOpen] = useState(false);
	const [leaving, setLeaving] = useState<ConEditionStaff>();
	const rows = buildStaffRows(edition);
	const filtered = rows.filter((row) => matchesSearch([row.person.name], search) && matchesStaffFilter(row, filter));

	const handleRemove = () => {
		if (!leaving) {
			return;
		}

		removeStaff.mutate(leaving, { onSuccess: () => setLeaving(undefined) });
	};

	return (
		<div className="staff-tab">
			<FilterBar
				filters={{
					ariaLabel: 'Filter',
					value: filter,
					onValueChange: setFilter,
					items: buildStaffFilters(rows),
				}}
				search={{
					value: search,
					placeholder: 'Zoek in de staff',
					ariaLabel: 'Zoek in de staff',
					onValueChange: setSearch,
				}}
				action={{
					variant: 'outline',
					value: 'Staff toevoegen',
					icon: 'plus',
					onClick: () => setIsAddOpen(true),
				}}
			/>

			{filtered.length === 0 && <p className="body is-small">Niemand gevonden.</p>}

			{filtered.length > 0 && (
				<StaffList
					edition={edition}
					items={filtered}
					onRemove={setLeaving}
				/>
			)}

			<p className="body is-caption">
				{settings.team_fills_roster
					? 'Wie hier staat, geeft door op welke dagen dat kan; daarna zet jij ze in blokken. '
					: 'Wie hier staat, kiest zelf blokken en zegt op welke dagen dat kan. '}
				Een vaste plek op de stand is er niet: wie er staat, helpt waar het nodig is.
			</p>

			<AddStaffDialog
				open={isAddOpen}
				takenMemberIds={staff.flatMap((person) => (person.memberId === undefined ? [] : [person.memberId]))}
				isPending={addStaff.isPending}
				onClose={() => setIsAddOpen(false)}
				onConfirm={(person) => addStaff.mutate({
					eventId: loaded.event.id,
					person,
				}, { onSuccess: () => setIsAddOpen(false) })}
			/>

			<Modal
				open={leaving !== undefined}
				onClose={() => setLeaving(undefined)}
				variant="danger"
				title={`${leaving?.name ?? ''} uit de staff halen?`}
				text="Die gaat ook uit het rooster en uit Meenemen."
				confirmLabel="Uit de staff"
				isConfirmPending={removeStaff.isPending}
				onConfirm={handleRemove}
			/>
		</div>
	);
};

export default StaffTab;
