// EditionDaysStep is the step "Dagen" of a new edition of a con: the first and the last day on a calendar, and per day
// its opening hours, taken over from last time, to choose from a list per half hour. The list for closing goes on into
// the night, so a day can run until the next morning. From a tablet up the hours stand in the rows; on a phone a row
// opens the day in a sheet.

import { useState } from 'react';

import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { buildTimeChoices } from '@/lib/events/buildTimeChoices';
import { addMinutes, getNextDay, isLaterOnDay, isOpenIntoNight } from '@/lib/events/calculateConDay';
import { formatBlockCount } from '@/lib/events/formatBlockCount';
import { formatDate, formatTimeOfDay, getDutchDay } from '@/lib/formatDates';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Card from '@/materials/components/Card/Card';
import Modal from '@/materials/components/Modal/Modal';
import { countBlocksInDay } from '@/materials/dashboard/events/ConPlanning/ConPlanning';
import type { ConDayDraft } from '@/materials/dashboard/events/ConPlanning/ConPlanning';
import DayPicker from '@/materials/forms/DayPicker/DayPicker';
import Field from '@/materials/forms/Field/Field';
import FieldRow from '@/materials/forms/FieldRow/FieldRow';
import Select from '@/materials/forms/Select/Select';

export type EditionDaysStepProps = {
	// The days of the edition, in their order.
	items: ConDayDraft[];
	// How long a block of the roster is, in minutes: a day says how many it gets.
	blockMinutes: number;
	// The name of the newest edition, whose opening hours the days take over ("Zomer 2027"). Defaults to none: the days
	// start with standard hours.
	latestName?: string;
	// Called with the first day after a click on the calendar, and with the first and the last after the next.
	onPick: (days: string[]) => void;
	// Called with a day after other hours are chosen.
	onItemChange: (item: ConDayDraft) => void;
	// Called with the day to take out.
	onRemove: (item: ConDayDraft) => void;
};

const HOURS_FORMAT = new Intl.NumberFormat('nl-NL');

const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

// "Za 11 dec" for a day of the con, and "Zaterdag 11 december" above its sheet.
const formatShortDayName = (day: string): string => capitalize(formatDate(`${day}T12:00:00Z`, 'shortWeekdayShortDay'));
const formatDayName = (day: string): string => capitalize(formatDate(`${day}T12:00:00Z`, 'weekdayDay'));

// The weekday after a day, for a day that closes in the night after it ("zondag").
const formatNextWeekday = (day: string): string => formatDate(`${getNextDay(day)}T12:00:00Z`, 'weekday');

// The day with another opening time. One that would then close before it opens closes half an hour after it.
const changeOpening = (day: ConDayDraft, opensAt: string): ConDayDraft => ({
	...day,
	opensAt,
	closesAt: isLaterOnDay(day.closesAt, opensAt) ? day.closesAt : addMinutes(opensAt, 30),
});

type DayHoursProps = {
	// The day.
	item: ConDayDraft;
	// Called with the day after another time is chosen.
	onChange: (item: ConDayDraft) => void;
};

// The two lists of times in the row of a day: from when until when it is open.
const DayHours = ({
	item,
	onChange,
}: DayHoursProps) => (
	<>
		<Select
			size="compact"
			items={buildTimeChoices(item.day, {
				value: item.opensAt,
				hasNight: false,
			})}
			value={item.opensAt}
			ariaLabel={`${formatShortDayName(item.day)} open om`}
			onValueChange={(opensAt) => onChange(changeOpening(item, opensAt ?? item.opensAt))}
		/>
		<span className="body is-small edition-days-step-until">tot</span>
		<Select
			size="compact"
			items={buildTimeChoices(item.day, {
				after: item.opensAt,
				value: item.closesAt,
			})}
			value={item.closesAt}
			ariaLabel={`${formatShortDayName(item.day)} open tot`}
			onValueChange={(closesAt) => onChange({
				...item,
				closesAt: closesAt ?? item.closesAt,
			})}
		/>
	</>
);

type DaySheetProps = DayHoursProps & {
	// How many blocks the day gets, in words.
	blocks: string;
	// Called by "Dag weghalen".
	onRemove: () => void;
	// Called by "Klaar", the cross and a swipe down; the times are changed as they are chosen.
	onClose: () => void;
};

// One day on a phone: its hours as two fields, and taking it out.
const DaySheet = ({
	item,
	blocks,
	onChange,
	onRemove,
	onClose,
}: DaySheetProps) => (
	<Modal
		open
		title={formatDayName(item.day)}
		text={isOpenIntoNight(item) ? `Open tot ${formatNextWeekday(item.day)} ${formatTimeOfDay(item.closesAt)} · ${blocks}` : blocks}
		confirmLabel="Klaar"
		cancelLabel=""
		action={{
			value: 'Dag weghalen',
			variant: 'outline-danger',
			onClick: onRemove,
		}}
		onConfirm={onClose}
		onClose={onClose}
	>
		<FieldRow>
			<Field label="Open om">
				<Select
					items={buildTimeChoices(item.day, {
						value: item.opensAt,
						hasNight: false,
					})}
					value={item.opensAt}
					onValueChange={(opensAt) => onChange(changeOpening(item, opensAt ?? item.opensAt))}
				/>
			</Field>
			<Field label="Tot">
				<Select
					items={buildTimeChoices(item.day, {
						after: item.opensAt,
						value: item.closesAt,
					})}
					value={item.closesAt}
					onValueChange={(closesAt) => onChange({
						...item,
						closesAt: closesAt ?? item.closesAt,
					})}
				/>
			</Field>
		</FieldRow>
	</Modal>
);

const EditionDaysStep = ({
	items,
	blockMinutes,
	latestName,
	onPick,
	onItemChange,
	onRemove,
}: EditionDaysStepProps) => {
	const isPhone = useMediaQuery(PHONE_QUERY);
	// The day open in the sheet on a phone, by its date.
	const [openDate, setOpenDate] = useState<string>();
	const openDay = items.find((item) => item.day === openDate);
	const firstDay = items[0]?.day;
	const lastDay = items.at(-1)?.day;
	// One day picked is the first and the last day at once, and the calendar waits for the last.
	const pickedDays = [...new Set([firstDay, lastDay])].filter((day) => day !== undefined);

	const formatBlocks = (day: ConDayDraft): string => formatBlockCount(countBlocksInDay(day, blockMinutes));

	return (
		<>
			<Columns className="edition-days-step">
				<Column
					span={{
						default: 12,
						desktop: 6,
					}}
				>
					<div className="edition-days-step-group">
						<p className="body is-small edition-days-step-title">Welke dagen?</p>
						<DayPicker
							value={pickedDays}
							mode="stretch"
							min={getDutchDay(new Date())}
							ariaLabel="Welke dagen?"
							onValueChange={onPick}
						/>
						{items.length === 1 && (
							<p className="body is-caption edition-days-step-note">
								<strong>Kies nu de laatste dag.</strong>
								{' Duurt de con één dag? Dan ben je al klaar.'}
							</p>
						)}
						{items.length !== 1 && <p className="body is-caption edition-days-step-note">Kies de eerste en de laatste dag.</p>}
					</div>
				</Column>
				<Column
					span={{
						default: 12,
						desktop: 6,
					}}
				>
					<div className="edition-days-step-group">
						<div className="edition-days-step-head">
							<p className="body is-small edition-days-step-title">Openingstijden</p>
							{latestName && items.length > 0 && <p className="body is-caption edition-days-step-note">{`van ${latestName}`}</p>}
						</div>
						{items.length === 0 && (
							<Card
								variant="filled"
								title="Nog geen dagen"
							>
								<p className="body is-small edition-days-step-note">
									{latestName
										? `Kies ze op de kalender. Elke dag krijgt dan de tijden van ${latestName}.`
										: 'Kies ze op de kalender. Daarna kies je per dag de tijden.'}
								</p>
							</Card>
						)}
						{items.map((item) => {
							const blocks = formatBlocks(item);
							const sub = isOpenIntoNight(item) ? `${blocks}, tot ${formatNextWeekday(item.day)}` : blocks;

							if (isPhone) {
								return (
									<Interactive
										key={item.day}
										className="edition-days-step-day"
										onClick={() => setOpenDate(item.day)}
									>
										<span className="edition-days-step-name">
											<span className="body is-small edition-days-step-title">{formatShortDayName(item.day)}</span>
											<span className="body is-caption edition-days-step-note">{sub}</span>
										</span>
										<span className="body is-small">{`${formatTimeOfDay(item.opensAt)} – ${formatTimeOfDay(item.closesAt)}`}</span>
										<Icon name="chevron-right" />
									</Interactive>
								);
							}

							return (
								<div
									key={item.day}
									className="edition-days-step-day"
								>
									<span className="edition-days-step-name">
										<span className="body is-small edition-days-step-title">{formatShortDayName(item.day)}</span>
										<span className="body is-caption edition-days-step-note">{sub}</span>
									</span>
									<DayHours
										item={item}
										onChange={onItemChange}
									/>
									<Button
										variant="text"
										icon="close"
										ariaLabel={`${formatShortDayName(item.day)} weghalen`}
										onClick={() => onRemove(item)}
									/>
								</div>
							);
						})}
						{items.length > 0 && (
							<p className="body is-caption edition-days-step-note">
								{items.some(isOpenIntoNight)
									? 'Na 23:30 gaat de lijst door in de nacht: een dag kan tot de volgende ochtend duren.'
									: `Een dag die niet uitkomt op ${HOURS_FORMAT.format(blockMinutes / 60)} uur, krijgt aan het eind een korter blok.`}
							</p>
						)}
					</div>
				</Column>
			</Columns>

			{isPhone && openDay && (
				<DaySheet
					item={openDay}
					blocks={`${formatBlocks(openDay)} van ${HOURS_FORMAT.format(blockMinutes / 60)} uur`}
					onChange={onItemChange}
					onRemove={() => {
						onRemove(openDay);
						setOpenDate(undefined);
					}}
					onClose={() => setOpenDate(undefined)}
				/>
			)}
		</>
	);
};

export default EditionDaysStep;
