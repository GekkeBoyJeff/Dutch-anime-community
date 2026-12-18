// ConPlanning is the part of the event form that only a con has: the days with their own opening hours, the roster
// (blocks of 2 hours, until when staff sign up, the minimum and maximum per block), the staff, what staff needs to know
// on the day, and whether visitors need their own con ticket. The page loads and saves them with the event
// (loadConDraft, saveConDraft).

import { useState } from 'react';

import { getConDayHours, getNextDay, hasConDayHours, isOpenIntoNight } from '@/lib/events/calculateConDay';
import { formatDate, formatTimeOfDay, parseDutchDateTime } from '@/lib/formatDates';
import { getFirstName } from '@/lib/members/getFirstName';
import Button from '@/materials/basics/Button/Button';
import Divider from '@/materials/basics/Divider/Divider';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Modal from '@/materials/components/Modal/Modal';
import type { PickedStaff } from '@/materials/dashboard/events/AddStaffDialog/AddStaffDialog';
import AddStaffDialog from '@/materials/dashboard/events/AddStaffDialog/AddStaffDialog';
import PersonChip from '@/materials/dashboard/PersonChip/PersonChip';
import Field from '@/materials/forms/Field/Field';
import FieldRow from '@/materials/forms/FieldRow/FieldRow';
import NumberField from '@/materials/forms/NumberField/NumberField';
import Select from '@/materials/forms/Select/Select';
import Switch from '@/materials/forms/Switch/Switch';
import TextInput from '@/materials/forms/TextInput/TextInput';

// One day as the form holds it: the date and times as the browser's fields give them ("2026-11-21", "10:00").
export type ConDayDraft = {
	// The day's row, once it is saved.
	id?: number;
	// The date ("2026-11-21"), or empty while none is picked.
	day: string;
	// When the stand opens ("10:00").
	opensAt: string;
	// When the stand closes ("17:00").
	closesAt: string;
};

// One person on the staff as the form holds it: a member or just a name.
type StaffDraft = PickedStaff & {
	// Their staff row, once it is saved.
	id?: number;
};

// The con's part of the form: which convention it is an edition of, its days, its staff, the roster settings and what
// staff needs to know on the day.
export type ConDraft = {
	// The convention it is an edition of; null for a one-off con ("Geen conventie").
	conventionId: number | null;
	// The days with their opening hours.
	days: ConDayDraft[];
	// Who helps at the stand.
	staff: StaffDraft[];
	// How long one block is, in minutes.
	blockMinutes: number;
	// How many people a block needs; fewer is a gap.
	minPerBlock: number | null;
	// How many people fit in a block; then it is full.
	maxPerBlock: number | null;
	// "2026-11-18T23:59", or empty for "until the con starts".
	signupClosesAt: string;
	// When setting up starts ("2026-11-21T08:30"), or empty.
	setupAt: string;
	// The staff entrance ("Hal 7"), or empty.
	staffEntrance: string;
	// The stand ("F12, Fan Village"), or empty.
	stand: string;
	// Whether visitors need their own con ticket.
	isConTicketNeeded: boolean;
	// Where the con tickets are sold, or empty.
	ticketUrl: string;
	// Whether the event team puts everyone in the roster, instead of the staff choosing its own blocks. The steps of a
	// new edition ask it; this form keeps it as it is.
	isTeamFillingRoster: boolean;
};

// How many blocks a day of the con gets: its opening hours divided into blocks, a shorter one at the end counting as
// one. The days of this form show it, and so does the preview beside the form.
export const countBlocksInDay = (day: ConDayDraft, blockMinutes: number): number => {
	if (!hasConDayHours(day)) {
		return 0;
	}

	const { opensAt, closesAt } = getConDayHours(day);

	return Math.ceil((closesAt.getTime() - opensAt.getTime()) / (blockMinutes * MILLISECONDS_PER_MINUTE));
};

// The first and last day of the con, with the first opening and the last closing time. A con takes its own date and
// times from its days, which the agenda and the lists show; the form sets them when it saves and the preview shows them.
// A last day that runs into the night ends on the day after it.
export const getConDates = (draft: ConDraft) => {
	const days = draft.days.filter((day) => day.day).toSorted((first, second) => first.day.localeCompare(second.day));
	const first = days[0];
	const last = days.at(-1);

	return {
		date: first?.day ?? '',
		startTime: first?.opensAt ?? '',
		lastDate: last && isOpenIntoNight(last) ? getNextDay(last.day) : last?.day ?? '',
		endTime: last?.closesAt ?? '',
	};
};

export type ConPlanningProps = {
	// The con's part of the form as it is filled in now.
	value: ConDraft;
	// Called with the whole con part after every change.
	onValueChange: (value: ConDraft) => void;
};

// The lengths a block of the roster can have, to choose from.
export const BLOCK_LENGTHS = [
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

const MILLISECONDS_PER_MINUTE = 60 * 1000;

const MILLISECONDS_PER_DAY = 24 * 60 * MILLISECONDS_PER_MINUTE;

// "Zaterdag 21 nov" for a day field.
const formatDayLabel = (day: string): string => {
	if (!day) {
		return 'Kies een datum';
	}

	const label = formatDate(day, 'weekdayShortDay');

	return label.charAt(0).toUpperCase() + label.slice(1);
};

// "Di 9 maart" for the "Rooster" row on a phone; without a date staff sign up until the con starts.
const formatSignupCloses = (signupClosesAt: string): string => {
	if (!signupClosesAt) {
		return 'Tot de con begint';
	}

	const label = formatDate(parseDutchDateTime(signupClosesAt), 'shortWeekdayShortDay');

	return label.charAt(0).toUpperCase() + label.slice(1);
};

type ConSectionProps = {
	// The con's part of the form as it is filled in now.
	value: ConDraft;
	// Called with what changed.
	onChange: (change: Partial<ConDraft>) => void;
};

// The roster settings: the block length, until when staff sign up, and the minimum and maximum per block. On a
// computer they stand in the form; on a phone in the sheet that the "Rooster" rows open.
const RosterFields = ({
	value,
	onChange,
}: ConSectionProps) => (
	<>
		<FieldRow>
			<Field label="Blokken van">
				<Select
					items={BLOCK_LENGTHS}
					value={String(value.blockMinutes)}
					onValueChange={(blockMinutes) => onChange({ blockMinutes: Number(blockMinutes ?? 120) })}
				/>
			</Field>
			<Field
				label={value.isTeamFillingRoster ? 'Doorgeven kan tot' : 'Inschrijven kan tot'}
				description={value.isTeamFillingRoster ? 'Daarna deel jij het rooster in.' : 'Daarna staat het rooster vast.'}
			>
				<TextInput
					type="datetime-local"
					value={value.signupClosesAt}
					onChange={(change) => onChange({ signupClosesAt: change.target.value })}
				/>
			</Field>
		</FieldRow>
		<FieldRow>
			<Field
				label="Minimaal op de stand"
				description="Per blok. Minder is een gat."
			>
				<NumberField
					min={1}
					max={50}
					value={value.minPerBlock}
					onValueChange={(minPerBlock) => onChange({ minPerBlock })}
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
					onValueChange={(maxPerBlock) => onChange({ maxPerBlock })}
				/>
			</Field>
		</FieldRow>
	</>
);

type ConDayDialogProps = {
	// The day being changed; undefined while the dialog is closed.
	day?: ConDayDraft;
	// Called with what changed in the day.
	onChange: (change: Partial<ConDayDraft>) => void;
	// Called by "Dag weghalen".
	onRemove: () => void;
	// Called by "Klaar" and when the dialog closes.
	onClose: () => void;
};

// The sheet of one day: its date and opening hours, and "Dag weghalen". The change is in the form at once; "Klaar"
// only closes.
const ConDayDialog = ({
	day,
	onChange,
	onRemove,
	onClose,
}: ConDayDialogProps) => (
	<Modal
		open={day !== undefined}
		onClose={onClose}
		title={day ? formatDayLabel(day.day) : 'Dag'}
		text="De blokken vallen binnen de openingstijden van deze dag."
		confirmLabel="Klaar"
		cancelLabel=""
		onConfirm={onClose}
	>
		{day && (
			<>
				<Field label="Datum">
					<TextInput
						type="date"
						required
						value={day.day}
						onChange={(change) => onChange({ day: change.target.value })}
					/>
				</Field>
				<FieldRow>
					<Field label="Open om">
						<TextInput
							type="time"
							icon="clock"
							value={day.opensAt}
							onChange={(change) => onChange({ opensAt: change.target.value })}
						/>
					</Field>
					<Field label="Tot">
						<TextInput
							type="time"
							icon="clock"
							value={day.closesAt}
							onChange={(change) => onChange({ closesAt: change.target.value })}
						/>
					</Field>
				</FieldRow>
				<div>
					<Button
						variant="outline"
						icon="trash"
						value="Dag weghalen"
						onClick={onRemove}
					/>
				</div>
			</>
		)}
	</Modal>
);

// "Dagen en openingstijden". On a computer each day is a row with its opening hours in fields; on a phone a day is one
// line ("Vrijdag 12 maart 12:00 – 18:00 ›") that opens a sheet with its date and hours. The date of a day is changed in
// that sheet on every width. A new day is the day after the last one, with the same hours.
const ConDaysSection = ({
	value,
	onChange,
}: ConSectionProps) => {
	const [editingIndex, setEditingIndex] = useState<number>();
	const editing = editingIndex === undefined ? undefined : value.days[editingIndex];

	const updateDay = (index: number, change: Partial<ConDayDraft>) => onChange({
		days: value.days.map((day, dayIndex) => (dayIndex === index
			? {
				...day,
				...change,
			}
			: day)),
	});

	const handleRemoveDay = (index: number) => {
		setEditingIndex(undefined);
		onChange({ days: value.days.filter((_, dayIndex) => dayIndex !== index) });
	};

	// The day in the sheet, changed and removed by its place in the list.
	const handleEditingChange = (change: Partial<ConDayDraft>) => {
		if (editingIndex !== undefined) {
			updateDay(editingIndex, change);
		}
	};

	const handleEditingRemove = () => {
		if (editingIndex !== undefined) {
			handleRemoveDay(editingIndex);
		}
	};

	// A new day: the day after the last one, with the same hours, or an empty row for the first day.
	const handleAddDay = () => {
		const last = value.days.at(-1);
		let next = '';

		if (last?.day) {
			// Both days read as midnight UTC, so adding a day never meets a change to summer time.
			next = new Date(Date.parse(last.day) + MILLISECONDS_PER_DAY).toISOString().slice(0, 10);
		}

		onChange({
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
			<section className="con-planning-section">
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
									aria-label={`${formatDayLabel(day.day)} open om`}
									value={day.opensAt}
									onChange={(change) => updateDay(index, { opensAt: change.target.value })}
								/>
								<span className="body is-small">tot</span>
								<TextInput
									type="time"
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
									icon="close"
									ariaLabel={`${formatDayLabel(day.day)} weghalen`}
									onClick={() => handleRemoveDay(index)}
								/>
							</div>
							<Interactive onClick={() => setEditingIndex(index)}>
								<span className="body is-small con-planning-row-name">{formatDayLabel(day.day)}</span>
								<span className="body is-small con-planning-row-value">{`${formatTimeOfDay(day.opensAt)} – ${formatTimeOfDay(day.closesAt)}`}</span>
								<Icon name="chevron-right" />
							</Interactive>
						</li>
					))}
				</ul>
				<div>
					<Button
						variant="outline"
						icon="plus"
						value="Dag toevoegen"
						onClick={handleAddDay}
					/>
				</div>
			</section>

			<ConDayDialog
				day={editing}
				onChange={handleEditingChange}
				onRemove={handleEditingRemove}
				onClose={() => setEditingIndex(undefined)}
			/>
		</>
	);
};

// "Rooster": the roster settings, as fields on a computer and as three rows that open a sheet on a phone.
const ConRosterSection = ({
	value,
	onChange,
}: ConSectionProps) => {
	const [isRosterOpen, setIsRosterOpen] = useState(false);

	return (
		<>
			<section className="con-planning-section">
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
							<span className="body is-small con-planning-row-name">{value.isTeamFillingRoster ? 'Doorgeven tot' : 'Inschrijven tot'}</span>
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
				<p className="body is-caption con-planning-hint">Een dag die niet uitkomt op 2 uur, krijgt aan het eind een korter blok.</p>
			</section>

			<Modal
				open={isRosterOpen}
				onClose={() => setIsRosterOpen(false)}
				title="Rooster"
				text={value.isTeamFillingRoster
					? 'De staff geeft door wanneer ze kunnen; daarna deel jij het rooster in.'
					: 'De staff kiest zelf blokken; daarna staat het rooster vast.'}
				confirmLabel="Klaar"
				cancelLabel=""
				onConfirm={() => setIsRosterOpen(false)}
			>
				<RosterFields
					value={value}
					onChange={onChange}
				/>
			</Modal>
		</>
	);
};

// "Staff": who helps, as chips with their first name, and "Staff toevoegen". The form saves them with the con.
const ConStaffSection = ({
	value,
	onChange,
}: ConSectionProps) => {
	const [isAddStaffOpen, setIsAddStaffOpen] = useState(false);

	return (
		<>
			<section className="con-planning-section">
				<Title
					value="Staff"
					size={4}
					element="h2"
				/>
				<div className="con-planning-staff">
					{value.staff.map((person, index) => (
						<PersonChip
							key={person.id ?? `new-${person.memberId ?? person.name}`}
							name={getFirstName(person.name)}
							avatarUrl={person.avatarUrl}
							onRemove={() => onChange({ staff: value.staff.filter((_, staffIndex) => staffIndex !== index) })}
						/>
					))}
					<Button
						variant="dashed"
						icon="plus"
						value="Staff toevoegen"
						onClick={() => setIsAddStaffOpen(true)}
					/>
				</div>
				<p className="body is-caption con-planning-hint">Wie zich bij jou heeft aangemeld, of iemand zonder account met alleen een naam. Kan later ook, onder Staff.</p>
			</section>

			<AddStaffDialog
				open={isAddStaffOpen}
				takenMemberIds={value.staff.flatMap((person) => (person.memberId === undefined ? [] : [person.memberId]))}
				isPending={false}
				onClose={() => setIsAddStaffOpen(false)}
				onConfirm={(person) => {
					onChange({ staff: [...value.staff, person] });
					setIsAddStaffOpen(false);
				}}
			/>
		</>
	);
};

// "Op de dag" (not required): when setting up starts, the staff entrance and the stand.
const ConDayInfoSection = ({
	value,
	onChange,
}: ConSectionProps) => (
	<section className="con-planning-section">
		<h2 className="title is-h4">
			Op de dag
			<span className="body is-caption con-planning-optional">Niet verplicht</span>
		</h2>
		<FieldRow>
			<Field label="Opbouw">
				<TextInput
					type="datetime-local"
					value={value.setupAt}
					onChange={(change) => onChange({ setupAt: change.target.value })}
				/>
			</Field>
			<Field label="Ingang staff">
				<TextInput
					maxLength={100}
					placeholder="Hal 7"
					value={value.staffEntrance}
					onChange={(change) => onChange({ staffEntrance: change.target.value })}
				/>
			</Field>
		</FieldRow>
		<Field label="Stand">
			<TextInput
				maxLength={100}
				placeholder="F12, Fan Village"
				value={value.stand}
				onChange={(change) => onChange({ stand: change.target.value })}
			/>
		</Field>
		<p className="body is-caption con-planning-hint">
			{value.isTeamFillingRoster ? 'Na het publiceren geeft de staff door wanneer ze kunnen.' : 'Na het publiceren kiest de staff zelf blokken.'}
		</p>
	</section>
);

const ConPlanning = ({
	value,
	onValueChange,
}: ConPlanningProps) => {
	const updateDraft = (change: Partial<ConDraft>) => onValueChange({
		...value,
		...change,
	});

	return (
		<div className="con-planning">
			<Switch
				label="Bezoekers hebben een eigen conticket nodig"
				description="Op de eventpagina staat het, met een link naar de kaartverkoop"
				checked={value.isConTicketNeeded}
				onCheckedChange={(isConTicketNeeded) => updateDraft({ isConTicketNeeded })}
			/>
			{value.isConTicketNeeded && (
				<Field label="Kaartverkoop">
					<TextInput
						type="url"
						maxLength={300}
						placeholder="https://"
						value={value.ticketUrl}
						onChange={(change) => updateDraft({ ticketUrl: change.target.value })}
					/>
				</Field>
			)}

			<Divider />
			<ConDaysSection
				value={value}
				onChange={updateDraft}
			/>
			<Divider />
			<ConRosterSection
				value={value}
				onChange={updateDraft}
			/>
			<Divider />
			<ConStaffSection
				value={value}
				onChange={updateDraft}
			/>
			<Divider />
			<ConDayInfoSection
				value={value}
				onChange={updateDraft}
			/>
		</div>
	);
};

export default ConPlanning;
