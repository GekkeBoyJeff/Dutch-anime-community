'use client';

// 'use client' makes this component also run in the browser: it keeps the filter, the search and the open dialogs in
// state, and saves the staff there.

import { useState } from 'react';

import { classNames } from '@/lib/classNames';
import { RANK_LABELS } from '@/lib/dashboardModules';
import { formatBlockCount, buildStaffDay, formatWeekday } from '@/lib/loadConvention';
import type { ConventionStaff, LoadedConvention } from '@/lib/loadConvention';
import { getSupabase } from '@/lib/supabase';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import Tag from '@/materials/basics/Tag/Tag';
import Menu from '@/materials/components/Menu/Menu';
import Modal from '@/materials/components/Modal/Modal';
import { notify } from '@/materials/components/Notification/Notification';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import TextInput from '@/materials/forms/TextInput/TextInput';

import type { PickedStaff } from '../../_parts/AddStaffDialog';
import AddStaffDialog from '../../_parts/AddStaffDialog';

// The "Staff" tab of a con, for the event team: who helps and what they do each day, in words (never a bar per hour),
// with filters and a search. Here the team adds a member (who then picks their own blocks) or someone without an
// account as just a name (the team plans them in), and takes someone off the staff.

type StaffTabProps = {
	// The con with its staff and roster.
	convention: LoadedConvention;
	// Called after a change, to load the con again.
	onChange: () => void;
};

// The filters above the list.
type StaffFilter = 'all' | 'noBlocks' | 'oneDay' | 'noAccount';

// The day someone can only come on, when every other day they said "Kan niet" ("Alleen zaterdag").
const findOnlyDay = (convention: LoadedConvention, person: ConventionStaff): string | undefined => {
	const comingDays = convention.days.filter((day) => convention.canCome.get(`${person.id}:${day.id}`) !== false);
	const isOff = (dayId: number) => convention.canCome.get(`${person.id}:${dayId}`) === false;
	const offCount = convention.days.filter((day) => isOff(day.id)).length;

	const [onlyDay] = comingDays;

	if (onlyDay && convention.days.length > 1 && comingDays.length === 1 && offCount === convention.days.length - 1) {
		return `Alleen ${formatWeekday(onlyDay).toLowerCase()}`;
	}

	return undefined;
};

// "Zaterdag 21 nov" above a day's column.
const DAY_HEAD_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	weekday: 'long',
	day: 'numeric',
	month: 'short',
});

const formatDayHead = (date: Date): string => {
	const text = DAY_HEAD_FORMAT.format(date).replace('.', '');

	return text.charAt(0).toUpperCase() + text.slice(1);
};

// "8 uur", "7,5 uur".
const formatHours = (minutes: number): string => `${new Intl.NumberFormat('nl-NL').format(minutes / 60)} uur`;

const StaffTab = ({
	convention,
	onChange,
}: StaffTabProps) => {
	const { loaded, days, staff } = convention;
	const [filter, setFilter] = useState<StaffFilter>('all');
	const [search, setSearch] = useState('');
	const [isAddOpen, setIsAddOpen] = useState(false);
	const [leaving, setLeaving] = useState<ConventionStaff>();

	const rows = staff.map((person) => {
		const perDay = days.map((day) => buildStaffDay(convention, person.id, day));
		let minutes = 0;
		let blockCount = 0;

		for (const day of perDay) {
			minutes += day.minutes;
			blockCount += day.blocks.length;
		}

		const hasAnswered = days.some((day) => convention.canCome.has(`${person.id}:${day.id}`));

		return {
			person,
			perDay,
			minutes,
			blockCount,
			onlyDay: findOnlyDay(convention, person),
			isNew: blockCount === 0 && !hasAnswered,
		};
	});

	const counts = {
		all: rows.length,
		noBlocks: rows.filter((row) => row.blockCount === 0).length,
		oneDay: rows.filter((row) => row.onlyDay).length,
		noAccount: rows.filter((row) => row.person.memberId === undefined).length,
	};
	const filtered = rows.filter((row) => {
		if (search.trim() && !row.person.name.toLowerCase().includes(search.trim().toLowerCase())) {
			return false;
		}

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
	});

	// Who someone is under their name: their rank, or that they have no account.
	const formatStaffSub = (person: ConventionStaff, isNew: boolean): string => {
		if (!person.rank) {
			return 'Geen account · het event-team deelt in';
		}

		return isNew ? `${RANK_LABELS[person.rank]} · net toegevoegd` : RANK_LABELS[person.rank];
	};

	// Puts the person picked in "Staff toevoegen" on the staff: a member, who is told and picks their own blocks, or a
	// name that the event team plans in.
	const handleAdd = async (person: PickedStaff) => {
		const { error } = await getSupabase().from('staff').insert(person.memberId === undefined
			? {
				event_id: loaded.event.id,
				name: person.name,
			}
			: {
				event_id: loaded.event.id,
				member_id: person.memberId,
			});

		if (error) {
			notify({
				title: 'Toevoegen lukte niet. Probeer het opnieuw.',
				type: 'error',
			});
			return;
		}

		notify({
			title: person.memberId === undefined
				? `${person.name} staat in de staff, zonder blokken. Plan de blokken in het rooster.`
				: `${person.name} staat in de staff. Die krijgt een melding en kiest zelf blokken.`,
		});
		onChange();
	};

	const handleRemove = async () => {
		if (!leaving) {
			return;
		}

		const { error } = await getSupabase().from('staff').delete().eq('id', leaving.id);

		setLeaving(undefined);

		if (error) {
			notify({
				title: 'Weghalen lukte niet. Probeer het opnieuw.',
				type: 'error',
			});
			return;
		}

		notify({ title: `${leaving.name} staat niet meer in de staff.` });
		onChange();
	};

	return (
		<div className="con-staff">
			<div className="con-staff-filters">
				<SegmentedControl
					ariaLabel="Filter"
					value={filter}
					onValueChange={setFilter}
					items={[
						{
							value: 'all',
							label: 'Iedereen',
							count: counts.all,
						},
						{
							value: 'noBlocks',
							label: 'Zonder blokken',
							count: counts.noBlocks,
						},
						{
							value: 'oneDay',
							label: 'Eén dag',
							count: counts.oneDay,
						},
						{
							value: 'noAccount',
							label: 'Zonder account',
							count: counts.noAccount,
						},
					]}
				/>
				<div className="con-staff-tools">
					<TextInput
						size="small"
						icon="search"
						placeholder="Zoek in de staff"
						aria-label="Zoek in de staff"
						value={search}
						onChange={(change) => setSearch(change.target.value)}
					/>
					<Button
						variant="outline"
						size="small"
						value="Staff toevoegen"
						icon="plus"
						onClick={() => setIsAddOpen(true)}
					/>
				</div>
			</div>

			{filtered.length === 0 && <p className="body is-small">Niemand gevonden.</p>}

			{filtered.length > 0 && (
				<ul className="con-staff-list">
					<li
						className="con-staff-row is-head"
						aria-hidden="true"
					>
						<span className="con-staff-who">Wie</span>
						{days.map((day) => (
							<span
								key={day.id}
								className="con-staff-day"
							>
								{formatDayHead(day.date)}
							</span>
						))}
						<span className="con-staff-total">Samen</span>
						<span className="con-staff-menu" />
					</li>
					{filtered.map((row) => (
						<li
							key={row.person.id}
							className="con-staff-row"
						>
							<span className="con-staff-who">
								<Avatar
									src={row.person.avatarUrl}
									size={32}
								/>
								<span className="con-staff-name">
									<span className="body is-small con-staff-title">{row.person.name}</span>
									<span className="body is-caption con-staff-sub">{formatStaffSub(row.person, row.isNew)}</span>
								</span>
								{row.onlyDay && (
									<Tag
										value={row.onlyDay}
										tone="yellow"
										isPill
									/>
								)}
							</span>
							{days.map((day, index) => {
								const perDay = row.perDay[index] ?? buildStaffDay(convention, row.person.id, day);

								return (
									<span
										key={day.id}
										className="con-staff-day"
									>
										<span className="con-staff-day-label body is-caption">{formatWeekday(day, true)}</span>
										<span className="con-staff-day-text">
											<span className={classNames('body is-small con-staff-day-value', perDay.blocks.length === 0 && 'is-quiet')}>{perDay.text}</span>
											{perDay.blocks.length > 0 && <span className="body is-caption con-staff-day-count">{formatBlockCount(perDay.blocks.length)}</span>}
										</span>
									</span>
								);
							})}
							<span className="con-staff-total">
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
										onClick: () => setLeaving(row.person),
									},
								]}
								triggerLabel={`Acties voor ${row.person.name}`}
							/>
						</li>
					))}
				</ul>
			)}

			<p className="body is-caption">
				Wie hier staat, kiest zelf blokken van 2 uur en zegt op welke dagen dat kan. Een vaste plek op de stand is er niet: wie
				er staat, helpt waar het nodig is.
			</p>

			<AddStaffDialog
				open={isAddOpen}
				onOpenChange={setIsAddOpen}
				takenMemberIds={staff.flatMap((person) => (person.memberId === undefined ? [] : [person.memberId]))}
				onAdd={handleAdd}
			/>

			<Modal
				open={leaving !== undefined}
				onOpenChange={(open) => !open && setLeaving(undefined)}
				variant="danger"
				title={`${leaving?.name ?? ''} uit de staff halen?`}
				text="Die gaat ook uit het rooster en uit Meenemen."
				confirmLabel="Uit de staff"
				onConfirm={handleRemove}
			/>
		</div>
	);
};

export default StaffTab;
