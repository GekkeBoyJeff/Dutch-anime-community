import { useState } from 'react';

import { MILLISECONDS_PER_DAY } from '@/lib/durations';
import { getDutchDay, getDutchMoment, parseDutchDateTime } from '@/lib/formatDates';
import Button from '@/materials/basics/Button/Button';
import Popover from '@/materials/components/Popover/Popover';
import DayPicker from '@/materials/forms/DayPicker/DayPicker';
import Field from '@/materials/forms/Field/Field';
import FieldRow from '@/materials/forms/FieldRow/FieldRow';
import NumberField from '@/materials/forms/NumberField/NumberField';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import Select from '@/materials/forms/Select/Select';
import type { ConDraft, EditionDraft, NewEditionStart } from '@/modules/events/data/editionDraft';
import { buildTimeChoices } from '@/modules/events/lib/buildTimeChoices';
import type { ConDayTimes } from '@/modules/events/lib/calculateConDay';
import { formatMoment } from '@/modules/events/pages/NewEditionPage/describeEdition';

export type EditionRosterStepProps = {
	// The con as it is filled in so far.
	form: EditionDraft;
	// What the steps started from: the convention with its picture, and the newest edition.
	start: NewEditionStart;
	// Called with the con after a change.
	onFormChange: (form: EditionDraft) => void;
};

// How long a block can be, in minutes.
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

// The time signing up closes unless another is chosen: the last minute of its day.
const DEFAULT_CLOSING_TIME = '23:59';

// The day before a day, as the database writes a date ("2027-12-10" for "2027-12-11").
const getDayBefore = (day: string): string => new Date(new Date(`${day}T12:00:00Z`).getTime() - MILLISECONDS_PER_DAY).toISOString().slice(0, 10);

type DeadlineFieldProps = {
	// The moment as the database stores it, or null for "until the con starts".
	value: string | null;
	// The days of the con, marked on the calendar; the deadline is before the first.
	days: ConDayTimes[];
	// Whether the event team fills the roster: then it is until when the staff passes on when they can.
	isTeamFillingRoster: boolean;
	// Called with the moment after another day or time is chosen, or null for "until the con starts".
	onValueChange: (value: string | null) => void;
};

// "Inschrijven kan tot", or "Doorgeven wanneer je kunt, tot": the moment as a button that opens a calendar with the days
// of the con marked, and the time. Signing up closes from today to the day before the con: a moment that has passed would fix the roster before anyone
// chose, and from the con's first day the roster runs as on the day anyway.
const DeadlineField = ({
	value,
	days,
	isTeamFillingRoster,
	onValueChange,
}: DeadlineFieldProps) => {
	const [isOpen, setIsOpen] = useState(false);
	const label = isTeamFillingRoster ? 'Doorgeven wanneer je kunt, tot' : 'Inschrijven kan tot';
	// The day and the time on the Dutch clock, as the calendar and the list of times show them.
	const moment = value ? getDutchMoment(value) : '';
	const day = moment.slice(0, 10);
	const time = moment.slice(11, 16) || DEFAULT_CLOSING_TIME;
	const firstDay = days[0]?.day;
	const changeMoment = (field: string) => onValueChange(parseDutchDateTime(field).toISOString());

	return (
		<Field
			label={label}
			description={isTeamFillingRoster
				? 'Daarna deel jij in. De staff ziet de blokken pas als jij het rooster verstuurt.'
				: 'Tot dan wijzigt de staff zelf; daarna staat het rooster vast.'}
		>
			<Popover
				open={isOpen}
				onOpenChange={setIsOpen}
				title={label}
				confirmLabel="Klaar"
				cancelLabel=""
				onConfirm={() => setIsOpen(false)}
				action={value
					? {
						value: 'Tot de con begint',
						variant: 'text',
						onClick: () => onValueChange(null),
					}
					: undefined}
				trigger={(
					<Button
						variant="outline"
						icon="calendar"
						iconPosition="start"
						value={value ? formatMoment(value) : 'Tot de con begint'}
					/>
				)}
			>
				<DayPicker
					value={day ? [day] : []}
					mode="day"
					marked={days.map((item) => item.day)}
					min={getDutchDay(new Date())}
					max={firstDay ? getDayBefore(firstDay) : undefined}
					ariaLabel={label}
					onValueChange={([picked]) => (picked ? changeMoment(`${picked}T${time}`) : onValueChange(null))}
				/>
				<Field label="Om">
					<Select
						size="small"
						items={buildTimeChoices(day || getDutchDay(new Date()), {
							value: time,
							hasNight: false,
						})}
						value={time}
						disabled={!day}
						onValueChange={(chosen) => changeMoment(`${day}T${chosen ?? time}`)}
					/>
				</Field>
			</Popover>
		</Field>
	);
};

/**
 * EditionRosterStep is the step "Rooster" of a con: who puts the staff in it, until when, how long a block is and how
 * many stand in one, taken over from last time.
 */
const EditionRosterStep = ({
	form,
	onFormChange,
	start,
}: EditionRosterStepProps) => {
	const { conDraft } = form;
	const { latest } = start;
	const isBlockLengthOfLatest = latest?.conDraft.block_minutes === conDraft.block_minutes;
	const changeCon = (change: Partial<ConDraft>) => onFormChange({
		...form,
		conDraft: {
			...conDraft,
			...change,
		},
	});

	return (
		<div className="edition-roster-step">
			<div className="edition-roster-step-group">
				<p className="body is-small edition-roster-step-group-title">Wie zet de staff in het rooster?</p>
				<RadioGroup
					variant="card"
					ariaLabel="Wie zet de staff in het rooster?"
					items={[
						{
							value: 'choose',
							label: 'Iedereen kiest zelf',
							description: 'De staff tikt zelf blokken aan tot het inschrijven sluit. Daarna vul jij de gaten.',
						},
						{
							value: 'assign',
							label: 'Ik deel iedereen in',
							description: 'De staff geeft door wanneer ze kunnen. Jij zet ze in blokken en verstuurt het rooster; iedereen krijgt een melding.',
						},
					]}
					value={conDraft.team_fills_roster ? 'assign' : 'choose'}
					onValueChange={(way) => changeCon({ team_fills_roster: way === 'assign' })}
				/>
				<p className="body is-caption edition-roster-step-note">Iemand zonder account zet jij altijd zelf in.</p>
			</div>
			<DeadlineField
				value={conDraft.signup_closes_at}
				days={conDraft.days}
				isTeamFillingRoster={conDraft.team_fills_roster}
				onValueChange={(moment) => changeCon({ signup_closes_at: moment })}
			/>
			<Field
				label="Blokken van"
				description={latest && isBlockLengthOfLatest ? `Zoals bij ${latest.name}.` : undefined}
			>
				<Select
					items={BLOCK_LENGTHS}
					value={String(conDraft.block_minutes)}
					onValueChange={(minutes) => changeCon({ block_minutes: Number(minutes ?? conDraft.block_minutes) })}
				/>
			</Field>
			<FieldRow>
				<Field label="Minimaal op de stand">
					<NumberField
						min={1}
						max={50}
						value={conDraft.min_per_block}
						onValueChange={(least) => changeCon({ min_per_block: least })}
					/>
				</Field>
				<Field
					label="Maximaal op de stand"
					description="Daarna is een blok vol."
				>
					<NumberField
						min={1}
						max={50}
						value={conDraft.max_per_block}
						onValueChange={(most) => changeCon({ max_per_block: most })}
					/>
				</Field>
			</FieldRow>
		</div>
	);
};

export default EditionRosterStep;
