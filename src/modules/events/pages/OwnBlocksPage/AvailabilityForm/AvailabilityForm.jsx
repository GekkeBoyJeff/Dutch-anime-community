import { formatDate, formatDateTitle, formatTimeOfDay } from '@/lib/formatDates';
import Title from '@/materials/basics/Title/Title';
import Field from '@/materials/forms/Field/Field';
import SegmentedControl from '@/materials/forms/SegmentedControl/SegmentedControl';
import Select from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';
import { buildTimeChoices } from '@/modules/events/lib/buildTimeChoices';
import { isLaterOnDay } from '@/modules/events/lib/calculateConDay';

const PRESENCES = [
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
const formatDayName = (day) => {
	return formatDateTitle(day.date, 'weekdayDay');
};

// One day: its name and hours, how much of it they can come, and for a part from when until when, within the hours the
// stand is open.
const DayFields = ({
	// The day, for its name and its hours.
	day,
	// What is filled in for it. The part stays while another choice is made, so going back to it keeps the times.
	value,
	// Called with the day after every change.
	onValueChange,
}) => {
	const { presence, part } = value;
	const changePart = (change) => {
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

/**
 * AvailabilityForm is where someone on a con's staff passes on when they can, for an event team that deals out the
 * roster: per day the whole day, a part of it from when until when, or not, and a line for the team. The page saves it.
 */
const AvailabilityForm = ({
	// The days of the con with their opening hours.
	days,
	// The form as it is filled in now.
	// note: The line for the event team, or empty.
	value,
	// Who reads the line ("Name"), in the label above it.
	contactName,
	// Called with the form after every change.
	onValueChange,
}) => (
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
				onValueChange={(note) => onValueChange({
					...value,
					note,
				})}
			/>
		</Field>
	</div>
);

export default AvailabilityForm;
