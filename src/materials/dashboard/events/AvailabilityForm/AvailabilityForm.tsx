// AvailabilityForm is where someone on a con's staff passes on when they can, for an event team that deals out the
// roster: per day the whole day, a part of it from when until when, or not, and a line for the team. The page saves it.

import type { ConDayPart, ConEditionDay } from '@/data/events/conEdition';
import { buildTimeChoices } from '@/lib/events/buildTimeChoices';
import { isLaterOnDay } from '@/lib/events/calculateConDay';
import { formatDate, formatTimeOfDay } from '@/lib/formatDates';
import Title from '@/materials/basics/Title/Title';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import Field from '@/materials/forms/Field/Field';
import Select from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';

// How much of a day someone can come: all of it, a part, or nothing.
export type DayPresence = 'whole' | 'part' | 'none';

// What is filled in for one day. The part stays while another choice is made, so going back to it keeps the times.
export type DayAvailability = {
	dayId: number;
	presence: DayPresence;
	part: ConDayPart;
};

// The form as it is filled in.
export type AvailabilityDraft = {
	days: DayAvailability[];
	// The line for the event team, or empty.
	note: string;
};

export type AvailabilityFormProps = {
	// The days of the con with their opening hours.
	days: ConEditionDay[];
	// The form as it is filled in now.
	value: AvailabilityDraft;
	// Who reads the line ("Name"), in the label above it.
	contactName: string;
	// Called with the form after every change.
	onValueChange: (value: AvailabilityDraft) => void;
};

const PRESENCES: { value: DayPresence; label: string }[] = [
	{
		value: 'whole',
		label: 'De hele dag',
	},
	{
		value: 'part',
		label: 'Een deel',
	},
	{
		value: 'none',
		label: 'Kan niet',
	},
];

// "Zaterdag 21 november" above a day.
const formatDayName = (day: ConEditionDay): string => {
	const text = formatDate(day.date, 'weekdayDay');

	return text.charAt(0).toUpperCase() + text.slice(1);
};

type DayFieldsProps = {
	// The day, for its name and its hours.
	day: ConEditionDay;
	// What is filled in for it.
	value: DayAvailability;
	// Called with the day after every change.
	onValueChange: (value: DayAvailability) => void;
};

// One day: its name and hours, how much of it they can come, and for a part from when until when, within the hours the
// stand is open.
const DayFields = ({
	day,
	value,
	onValueChange,
}: DayFieldsProps) => {
	const { presence, part } = value;
	const changePart = (change: Partial<ConDayPart>) => {
		const next = {
			...part,
			...change,
		};

		onValueChange({
			...value,
			part: {
				from: next.from,
				// A part that would end before it starts runs until the doors close.
				until: isLaterOnDay(next.until, next.from) ? next.until : day.closesAt,
			},
		});
	};

	return (
		<section className="availability-form-day">
			<div className="availability-form-head">
				<Title
					value={formatDayName(day)}
					size="card"
				/>
				<p className="body is-small availability-form-hours">{`${formatTimeOfDay(day.opensAt)} – ${formatTimeOfDay(day.closesAt)}`}</p>
			</div>
			<SegmentedControl
				items={PRESENCES}
				value={presence}
				ariaLabel={`Wanneer kun je op ${formatDate(day.date, 'weekday')}?`}
				onValueChange={(chosen) => onValueChange({
					...value,
					presence: chosen,
				})}
			/>
			{presence === 'part' && (
				<div className="availability-form-part">
					<span className="body is-small">Van</span>
					<Select
						size="small"
						items={[
							{
								value: day.opensAt,
							},
							...buildTimeChoices(day.day, {
								after: day.opensAt,
								before: day.closesAt,
							}),
						]}
						value={part.from}
						ariaLabel={`${formatDayName(day)}, van`}
						onValueChange={(from) => changePart({ from: from ?? part.from })}
					/>
					<span className="body is-small">tot</span>
					<Select
						size="small"
						items={[
							...buildTimeChoices(day.day, {
								after: part.from,
								before: day.closesAt,
							}),
							{
								value: day.closesAt,
							},
						]}
						value={part.until}
						ariaLabel={`${formatDayName(day)}, tot`}
						onValueChange={(until) => changePart({ until: until ?? part.until })}
					/>
				</div>
			)}
		</section>
	);
};

const AvailabilityForm = ({
	days,
	value,
	contactName,
	onValueChange,
}: AvailabilityFormProps) => (
	<div className="availability-form">
		{days.map((day) => {
			const dayValue = value.days.find((item) => item.dayId === day.id);

			return dayValue && (
				<DayFields
					key={day.id}
					day={day}
					value={dayValue}
					onValueChange={(changed) => onValueChange({
						...value,
						days: value.days.map((item) => (item.dayId === changed.dayId ? changed : item)),
					})}
				/>
			);
		})}
		<Field
			label={`Iets voor ${contactName}`}
			description="Niet verplicht."
		>
			<TextInput
				maxLength={200}
				placeholder="Ik kom met de trein, zondag pas om 12:00."
				value={value.note}
				onChange={(change) => onValueChange({
					...value,
					note: change.target.value,
				})}
			/>
		</Field>
	</div>
);

export default AvailabilityForm;
