'use client';

// 'use client' makes this part also run in the browser: it keeps which day or dialog is open in state.

import { useState } from 'react';

import { getSupabase } from '@/lib/supabase';
import Button from '@/materials/basics/Button/Button';
import Divider from '@/materials/basics/Divider/Divider';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Modal from '@/materials/components/Modal/Modal';
import PersonChip from '@/materials/dashboard/PersonChip/PersonChip';
import Field from '@/materials/forms/Field/Field';
import NumberField from '@/materials/forms/NumberField/NumberField';
import Select from '@/materials/forms/Select/Select';
import Switch from '@/materials/forms/Switch/Switch';
import TextInput from '@/materials/forms/TextInput/TextInput';

import type { PickedStaff } from '../../_parts/AddStaffDialog';
import AddStaffDialog from '../../_parts/AddStaffDialog';

// The parts of the event form that only a con has: the days with their own opening hours, the roster (blocks of 2
// hours, until when staff sign up, the minimum and maximum per block), the staff, what staff needs to know on the day,
// and whether visitors need their own con ticket. It also loads and saves them, because only this form writes them.

// One day as the form holds it: the date and times as the browser's fields give them ("2026-11-21", "10:00").
type ConDayDraft = {
	// The day's row, once it is saved.
	id?: number;
	day: string;
	opensAt: string;
	closesAt: string;
};

// One person on the staff as the form holds it: a member or just a name.
type StaffDraft = PickedStaff & {
	// Their staff row, once it is saved.
	id?: number;
};

// The con's part of the form: its days, its staff, the roster settings and what staff needs to know on the day.
export type ConDraft = {
	days: ConDayDraft[];
	staff: StaffDraft[];
	blockMinutes: number;
	minPerBlock: number | null;
	maxPerBlock: number | null;
	// "2026-11-18T23:59", or empty for "until the con starts".
	signupClosesAt: string;
	setupAt: string;
	staffEntrance: string;
	stand: string;
	isConTicketNeeded: boolean;
	ticketUrl: string;
};

type ConPlanningProps = {
	// The con's part of the form as it is filled in now.
	value: ConDraft;
	// Called with the whole con part after every change.
	onChange: (value: ConDraft) => void;
};

export const EMPTY_CON_DRAFT: ConDraft = {
	days: [],
	staff: [],
	blockMinutes: 120,
	minPerBlock: 3,
	maxPerBlock: 6,
	signupClosesAt: '',
	setupAt: '',
	staffEntrance: '',
	stand: '',
	isConTicketNeeded: false,
	ticketUrl: '',
};

const BLOCK_LENGTHS = [
	{
		value: '60',
		label: '1 uur',
	},
	{
		value: '90',
		label: '1,5 uur',
	},
	{
		value: '120',
		label: '2 uur · standaard',
	},
	{
		value: '180',
		label: '3 uur',
	},
	{
		value: '240',
		label: '4 uur',
	},
];

const HOURS_FORMAT = new Intl.NumberFormat('nl-NL');
const DEADLINE_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	weekday: 'short',
	day: 'numeric',
	month: 'long',
});

const DAY_LABEL_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	weekday: 'long',
	day: 'numeric',
	month: 'long',
});

// A moment as a datetime-local field writes it, in the browser's own time zone ("2026-11-18T23:59").
const toMomentField = (value: string | null): string => {
	if (!value) {
		return '';
	}

	const date = new Date(value);

	return `${date.toLocaleDateString('sv-SE')}T${date.toLocaleTimeString('nl-NL', {
		hour: '2-digit',
		minute: '2-digit',
	})}`;
};

// How many blocks a day gets: the hours divided into blocks, a shorter one at the end counting as one.
export const countBlocksInDay = (day: ConDayDraft, blockMinutes: number): number => {
	if (!day.opensAt || !day.closesAt) {
		return 0;
	}

	const [openHour = 0, openMinute = 0] = day.opensAt.split(':').map(Number);
	const [closeHour = 0, closeMinute = 0] = day.closesAt.split(':').map(Number);
	const minutes = (closeHour * 60 + closeMinute) - (openHour * 60 + openMinute);

	return minutes > 0 ? Math.ceil(minutes / blockMinutes) : 0;
};

// "Zaterdag 21 november" for a day field.
const formatDayLabel = (day: string): string => {
	if (!day) {
		return 'Kies een datum';
	}

	const label = DAY_LABEL_FORMAT.format(new Date(`${day}T12:00:00`));

	return label.charAt(0).toUpperCase() + label.slice(1);
};

// "Di 9 maart" for the "Rooster" row on a phone; without a date staff sign up until the con starts.
const formatSignupCloses = (signupClosesAt: string): string => {
	if (!signupClosesAt) {
		return 'Tot de con begint';
	}

	const label = DEADLINE_FORMAT.format(new Date(signupClosesAt));

	return label.charAt(0).toUpperCase() + label.slice(1);
};

// Loads a con's settings, days and staff into the form.
export const loadConDraft = async (eventId: number): Promise<ConDraft> => {
	const supabase = getSupabase();
	const [settingsResult, daysResult, staffResult] = await Promise.all([
		supabase.from('conventions').select('*').eq('event_id', eventId).single(),
		supabase.from('convention_days').select('*').eq('event_id', eventId).order('day'),
		supabase.rpc('con_staff', { target_event: eventId }),
	]);

	if (settingsResult.error) {
		throw settingsResult.error;
	}

	if (daysResult.error) {
		throw daysResult.error;
	}

	if (staffResult.error) {
		throw staffResult.error;
	}

	const settings = settingsResult.data;

	return {
		days: daysResult.data.map((day) => ({
			id: day.id,
			day: day.day,
			opensAt: day.opens_at.slice(0, 5),
			closesAt: day.closes_at.slice(0, 5),
		})),
		// Someone without an account has no member id and no photo (con_staff gives null for both).
		staff: staffResult.data.map((person) => ({
			id: person.staff_id,
			memberId: person.member_id ?? undefined,
			name: person.name,
			avatarUrl: person.avatar_url ?? undefined,
		})),
		blockMinutes: settings.block_minutes,
		minPerBlock: settings.min_per_block,
		maxPerBlock: settings.max_per_block,
		signupClosesAt: toMomentField(settings.signup_closes_at),
		setupAt: toMomentField(settings.setup_at),
		staffEntrance: settings.staff_entrance ?? '',
		stand: settings.stand ?? '',
		isConTicketNeeded: settings.needs_con_ticket,
		ticketUrl: settings.ticket_url ?? '',
	};
};

// The first and last day of the con, with the first opening and the last closing time, for the event's own date and
// time (the agenda and the lists show those).
export const getConDates = (draft: ConDraft) => {
	const days = draft.days.filter((day) => day.day).toSorted((first, second) => first.day.localeCompare(second.day));
	const first = days[0];
	const last = days.at(-1);

	return {
		date: first?.day ?? '',
		startTime: first?.opensAt ?? '',
		lastDate: last?.day ?? '',
		endTime: last?.closesAt ?? '',
	};
};

// Adds and removes staff as the form says. A member who is added gets a notification (trigger notify_new_staff);
// someone who is removed also leaves the roster (their entries go with the staff row).
const saveStaff = async (eventId: number, draft: ConDraft, saved: ConDraft | undefined, isCopy: boolean) => {
	const supabase = getSupabase();
	const savedStaff = isCopy ? [] : saved?.staff ?? [];
	const keptIds = new Set(draft.staff.map((person) => person.id));
	const removedIds = savedStaff.flatMap((person) => (person.id !== undefined && !keptIds.has(person.id) ? [person.id] : []));
	const added = draft.staff.filter((person) => isCopy || person.id === undefined);

	if (removedIds.length > 0) {
		const { error } = await supabase.from('staff').delete().in('id', removedIds);

		if (error) {
			throw error;
		}
	}

	if (added.length === 0) {
		return;
	}

	// A staff row holds a member or a name, never both (a check constraint on the staff table).
	const { error } = await supabase.from('staff').insert(added.map((person) => ({
		event_id: eventId,
		member_id: person.memberId ?? null,
		name: person.memberId === undefined ? person.name : null,
	})));

	if (error) {
		throw error;
	}
};

// Saves the con's settings, days and staff, and makes the blocks of every day whose hours or block length changed.
// The database refuses new blocks for a day where people already stand (generate_blocks); that error comes back.
// `isCopy` is true for a copy ("Dupliceren"): its days and staff are new rows, not the original's.
export const saveConDraft = async (eventId: number, draft: ConDraft, saved: ConDraft | undefined, isCopy: boolean) => {
	const supabase = getSupabase();
	const { error: settingsError } = await supabase
		.from('conventions')
		.update({
			block_minutes: draft.blockMinutes,
			min_per_block: draft.minPerBlock ?? 1,
			max_per_block: draft.maxPerBlock ?? draft.minPerBlock ?? 1,
			signup_closes_at: draft.signupClosesAt ? new Date(draft.signupClosesAt).toISOString() : null,
			setup_at: draft.setupAt ? new Date(draft.setupAt).toISOString() : null,
			staff_entrance: draft.staffEntrance.trim() || null,
			stand: draft.stand.trim() || null,
			needs_con_ticket: draft.isConTicketNeeded,
			ticket_url: draft.isConTicketNeeded ? draft.ticketUrl.trim() || null : null,
		})
		.eq('event_id', eventId);

	if (settingsError) {
		throw settingsError;
	}

	const savedDays = isCopy ? [] : saved?.days ?? [];
	const keptIds = new Set(draft.days.map((day) => day.id));
	const removedIds = savedDays.flatMap((day) => (day.id !== undefined && !keptIds.has(day.id) ? [day.id] : []));
	const isNewLength = saved !== undefined && saved.blockMinutes !== draft.blockMinutes;

	if (removedIds.length > 0) {
		const { error } = await supabase.from('convention_days').delete().in('id', removedIds);

		if (error) {
			throw error;
		}
	}

	for (const day of draft.days) {
		if (!day.day || !day.opensAt || !day.closesAt) {
			continue;
		}

		const before = savedDays.find((item) => item.id === day.id);
		let dayId = isCopy ? undefined : day.id;

		if (dayId === undefined) {
			const { data, error } = await supabase
				.from('convention_days')
				.insert({
					event_id: eventId,
					day: day.day,
					opens_at: day.opensAt,
					closes_at: day.closesAt,
				})
				.select('id')
				.single();

			if (error) {
				throw error;
			}

			dayId = data.id;
		} else if (before && (before.day !== day.day || before.opensAt !== day.opensAt || before.closesAt !== day.closesAt)) {
			const { error } = await supabase
				.from('convention_days')
				.update({
					day: day.day,
					opens_at: day.opensAt,
					closes_at: day.closesAt,
				})
				.eq('id', dayId);

			if (error) {
				throw error;
			}
		} else if (!isNewLength) {
			continue;
		}

		const { error } = await supabase.rpc('generate_blocks', { target_day: dayId });

		if (error) {
			throw error;
		}
	}

	await saveStaff(eventId, draft, saved, isCopy);
};

// The roster settings: the block length, until when staff sign up, and the minimum and maximum per block. On a
// computer they stand in the form; on a phone in the sheet that the "Rooster" rows open.
const RosterFields = ({
	value,
	onChange,
}: ConPlanningProps) => {
	const updateDraft = (change: Partial<ConDraft>) => onChange({
		...value,
		...change,
	});

	return (
		<>
			<div className="events-form-pair">
				<Field label="Blokken van">
					<Select
						size="small"
						items={BLOCK_LENGTHS}
						value={String(value.blockMinutes)}
						onValueChange={(blockMinutes) => updateDraft({ blockMinutes: Number(blockMinutes ?? 120) })}
					/>
				</Field>
				<Field
					label="Inschrijven kan tot"
					description="Daarna staat het rooster vast."
				>
					<TextInput
						type="datetime-local"
						size="small"
						value={value.signupClosesAt}
						onChange={(change) => updateDraft({ signupClosesAt: change.target.value })}
					/>
				</Field>
			</div>
			<div className="events-form-pair">
				<Field
					label="Minimaal op de stand"
					description="Per blok. Minder is een gat."
				>
					<NumberField
						min={1}
						max={50}
						value={value.minPerBlock}
						onValueChange={(minPerBlock) => updateDraft({ minPerBlock })}
					/>
				</Field>
				<Field
					label="Maximaal op de stand"
					description="Daarna is een blok vol."
				>
					<NumberField
						min={value.minPerBlock ?? 1}
						max={50}
						value={value.maxPerBlock}
						onValueChange={(maxPerBlock) => updateDraft({ maxPerBlock })}
					/>
				</Field>
			</div>
		</>
	);
};

// The con's own sections of the form. On a computer each day is a row with its opening hours in fields; on a phone a
// day is one line ("Vrijdag 12 maart 12:00 – 18:00 ›") that opens a sheet with its date and hours. The date of a day
// is changed in that sheet on every width.
const ConPlanning = ({
	value,
	onChange,
}: ConPlanningProps) => {
	const [editingIndex, setEditingIndex] = useState<number>();
	const [isAddStaffOpen, setIsAddStaffOpen] = useState(false);
	const [isRosterOpen, setIsRosterOpen] = useState(false);
	const editing = editingIndex === undefined ? undefined : value.days[editingIndex];

	const updateDraft = (change: Partial<ConDraft>) => onChange({
		...value,
		...change,
	});

	const updateDay = (index: number, change: Partial<ConDayDraft>) => updateDraft({
		days: value.days.map((day, dayIndex) => (dayIndex === index
			? {
				...day,
				...change,
			}
			: day)),
	});

	const handleRemoveDay = (index: number) => {
		setEditingIndex(undefined);
		updateDraft({ days: value.days.filter((_, dayIndex) => dayIndex !== index) });
	};

	// A new day: the day after the last one, with the same hours, or an empty row for the first day.
	const handleAddDay = () => {
		const last = value.days.at(-1);
		let next = '';

		if (last?.day) {
			const date = new Date(`${last.day}T12:00:00`);

			date.setDate(date.getDate() + 1);
			next = date.toLocaleDateString('sv-SE');
		}

		updateDraft({
			days: [
				...value.days,
				{
					day: next,
					opensAt: last?.opensAt ?? '10:00',
					closesAt: last?.closesAt ?? '17:00',
				},
			],
		});
	};

	return (
		<>
			<Switch
				label="Bezoekers hebben een eigen conticket nodig"
				description="Op de eventpagina staat het, met een link naar de kaartverkoop"
				checked={value.isConTicketNeeded}
				onCheckedChange={(isConTicketNeeded) => updateDraft({ isConTicketNeeded })}
			/>
			{value.isConTicketNeeded && (
				<Field label="Kaartverkoop">
					<TextInput
						size="small"
						type="url"
						maxLength={300}
						placeholder="https://"
						value={value.ticketUrl}
						onChange={(change) => updateDraft({ ticketUrl: change.target.value })}
					/>
				</Field>
			)}

			<Divider />

			<section className="plan-event-section">
				<Title
					value="Dagen en openingstijden"
					size={4}
					element="h2"
				/>
				<ul className="con-planning-list">
					{value.days.map((day, index) => (
						<li
							key={day.id ?? `new-${index}`}
							className="con-planning-item"
						>
							<div className="con-planning-day">
								<Interactive
									value={formatDayLabel(day.day)}
									ariaLabel={`${formatDayLabel(day.day)}: datum veranderen`}
									className="con-planning-day-label"
									onClick={() => setEditingIndex(index)}
								/>
								<TextInput
									type="time"
									size="small"
									aria-label={`${formatDayLabel(day.day)} open om`}
									value={day.opensAt}
									onChange={(change) => updateDay(index, { opensAt: change.target.value })}
								/>
								<span className="body is-small">tot</span>
								<TextInput
									type="time"
									size="small"
									aria-label={`${formatDayLabel(day.day)} open tot`}
									value={day.closesAt}
									onChange={(change) => updateDay(index, { closesAt: change.target.value })}
								/>
								<Tag
									value={`${countBlocksInDay(day, value.blockMinutes)} blokken`}
									tone="purple"
									isPill
								/>
								<Button
									variant="outline"
									size="small"
									icon="close"
									ariaLabel={`${formatDayLabel(day.day)} weghalen`}
									onClick={() => handleRemoveDay(index)}
								/>
							</div>
							<Interactive onClick={() => setEditingIndex(index)}>
								<span className="body is-small con-planning-row-name">{formatDayLabel(day.day)}</span>
								<span className="body is-small con-planning-row-value">{`${day.opensAt} – ${day.closesAt}`}</span>
								<Icon name="chevron-right" />
							</Interactive>
						</li>
					))}
				</ul>
				<div>
					<Button
						variant="outline"
						size="small"
						icon="plus"
						value="Dag toevoegen"
						onClick={handleAddDay}
					/>
				</div>
			</section>

			<Modal
				open={editing !== undefined}
				onOpenChange={(open) => !open && setEditingIndex(undefined)}
				title={editing ? formatDayLabel(editing.day) : 'Dag'}
				text="De staff kiest blokken binnen de openingstijden van deze dag."
				confirmLabel="Klaar"
				cancelLabel=""
				onConfirm={() => setEditingIndex(undefined)}
			>
				{editing && editingIndex !== undefined && (
					<>
						<Field label="Datum">
							<TextInput
								type="date"
								size="small"
								required
								value={editing.day}
								onChange={(change) => updateDay(editingIndex, { day: change.target.value })}
							/>
						</Field>
						<div className="events-form-pair">
							<Field label="Open om">
								<TextInput
									type="time"
									size="small"
									icon="clock"
									value={editing.opensAt}
									onChange={(change) => updateDay(editingIndex, { opensAt: change.target.value })}
								/>
							</Field>
							<Field label="Tot">
								<TextInput
									type="time"
									size="small"
									icon="clock"
									value={editing.closesAt}
									onChange={(change) => updateDay(editingIndex, { closesAt: change.target.value })}
								/>
							</Field>
						</div>
						<div>
							<Button
								variant="outline"
								size="small"
								icon="trash"
								value="Dag weghalen"
								onClick={() => handleRemoveDay(editingIndex)}
							/>
						</div>
					</>
				)}
			</Modal>

			<Divider />

			<section className="plan-event-section">
				<Title
					value="Rooster"
					size={4}
					element="h2"
				/>
				<ul className="con-planning-list is-hidden">
					<li className="con-planning-item">
						<Interactive onClick={() => setIsRosterOpen(true)}>
							<span className="body is-small con-planning-row-name">Blokken van</span>
							<span className="body is-small con-planning-row-value">{`${HOURS_FORMAT.format(value.blockMinutes / 60)} uur`}</span>
							<Icon name="chevron-right" />
						</Interactive>
					</li>
					<li className="con-planning-item">
						<Interactive onClick={() => setIsRosterOpen(true)}>
							<span className="body is-small con-planning-row-name">Inschrijven tot</span>
							<span className="body is-small con-planning-row-value">{formatSignupCloses(value.signupClosesAt)}</span>
							<Icon name="chevron-right" />
						</Interactive>
					</li>
					<li className="con-planning-item">
						<Interactive onClick={() => setIsRosterOpen(true)}>
							<span className="body is-small con-planning-row-name">Per blok</span>
							<span className="body is-small con-planning-row-value">{`${value.minPerBlock ?? 1} tot ${value.maxPerBlock ?? value.minPerBlock ?? 1} mensen`}</span>
							<Icon name="chevron-right" />
						</Interactive>
					</li>
				</ul>
				<div className="con-planning-roster">
					<RosterFields
						value={value}
						onChange={onChange}
					/>
				</div>
				<p className="body is-caption plan-event-hint">Een dag die niet uitkomt op 2 uur, krijgt aan het eind een korter blok.</p>
			</section>

			<Modal
				open={isRosterOpen}
				onOpenChange={setIsRosterOpen}
				title="Rooster"
				text="De staff kiest zelf blokken; daarna staat het rooster vast."
				confirmLabel="Klaar"
				cancelLabel=""
				onConfirm={() => setIsRosterOpen(false)}
			>
				<RosterFields
					value={value}
					onChange={onChange}
				/>
			</Modal>

			<Divider />

			<section className="plan-event-section">
				<Title
					value="Staff"
					size={4}
					element="h2"
				/>
				<div className="con-planning-staff">
					{value.staff.map((person, index) => (
						<PersonChip
							key={person.id ?? `new-${person.memberId ?? person.name}`}
							name={person.name.split(' ')[0] ?? person.name}
							avatarUrl={person.avatarUrl}
							onRemove={() => updateDraft({ staff: value.staff.filter((_, staffIndex) => staffIndex !== index) })}
						/>
					))}
					<Button
						variant="dashed"
						size="small"
						icon="plus"
						iconPosition="start"
						value="Staff toevoegen"
						onClick={() => setIsAddStaffOpen(true)}
					/>
				</div>
				<p className="body is-caption plan-event-hint">Wie zich bij jou heeft aangemeld, of iemand zonder account met alleen een naam. Kan later ook, onder Staff.</p>
			</section>

			<AddStaffDialog
				open={isAddStaffOpen}
				onOpenChange={setIsAddStaffOpen}
				takenMemberIds={value.staff.flatMap((person) => (person.memberId === undefined ? [] : [person.memberId]))}
				onAdd={(person) => updateDraft({ staff: [...value.staff, person] })}
			/>

			<Divider />

			<section className="plan-event-section">
				<h2 className="title is-h4">
					Op de dag
					<span className="body is-caption plan-event-optional">Niet verplicht</span>
				</h2>
				<div className="events-form-pair">
					<Field label="Opbouw">
						<TextInput
							type="datetime-local"
							size="small"
							value={value.setupAt}
							onChange={(change) => updateDraft({ setupAt: change.target.value })}
						/>
					</Field>
					<Field label="Ingang staff">
						<TextInput
							size="small"
							maxLength={100}
							placeholder="Hal 7"
							value={value.staffEntrance}
							onChange={(change) => updateDraft({ staffEntrance: change.target.value })}
						/>
					</Field>
				</div>
				<Field label="Stand">
					<TextInput
						size="small"
						maxLength={100}
						placeholder="F12, Fan Village"
						value={value.stand}
						onChange={(change) => updateDraft({ stand: change.target.value })}
					/>
				</Field>
				<p className="body is-caption plan-event-hint">Na het publiceren kiest de staff zelf blokken.</p>
			</section>
		</>
	);
};

export default ConPlanning;
