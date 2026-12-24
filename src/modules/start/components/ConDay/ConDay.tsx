import { useState } from 'react';

import { MILLISECONDS_PER_MINUTE } from '@/lib/durations';
import { countDaysBetween, formatDate, formatDateTitle } from '@/lib/formatDates';
import { buildEventPageUrl } from '@/lib/urls/buildEventUrls';
import Alert from '@/materials/basics/Alert/Alert';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import ListItem from '@/materials/components/ListItem/ListItem';
import DayCalendar from '@/materials/dashboard/DayCalendar/DayCalendar';
import ConPracticalRow from '@/modules/events/components/ConPracticalRow/ConPracticalRow';
import ProgrammeItemDialog from '@/modules/events/components/ProgrammeItemDialog/ProgrammeItemDialog';
import type { ConEditionDay, LoadedConEdition } from '@/modules/events/data/conEdition';
import { buildRosterCalendar } from '@/modules/events/lib/buildRosterCalendar';
import { buildRosterNotice } from '@/modules/events/lib/buildRosterNotice';
import type { OwnShift } from '@/modules/events/lib/calculateRoster';
import { findNextOwnShift, isRosterHidden } from '@/modules/events/lib/calculateRoster';
import { findContactName } from '@/modules/events/lib/findContactName';
import { findConTasks } from '@/modules/events/lib/findConTasks';
import { isOwnDayDone } from '@/modules/events/lib/isOwnDayDone';
import DoneShiftCard from '@/modules/start/components/DoneShiftCard/DoneShiftCard';
import PackingNightCard from '@/modules/start/components/PackingNightCard/PackingNightCard';
import ShiftAskCard from '@/modules/start/components/ShiftAskCard/ShiftAskCard';
import ShiftCard from '@/modules/start/components/ShiftCard/ShiftCard';
import ShiftStatus from '@/modules/start/components/ShiftStatus/ShiftStatus';
import type { Tables } from '@/types/database.types';

// The whole minutes from one moment to the next, rounded up, and never below 0.
const countMinutesBetween = (from: Date, to: Date): number => Math.max(Math.ceil((to.getTime() - from.getTime()) / MILLISECONDS_PER_MINUTE), 0);

// A number of minutes in words: "2 uur 55", "29 minuten", "3 uur".
const formatDuration = (minutes: number): string => {
	const hours = Math.floor(minutes / 60);
	const rest = minutes % 60;

	if (hours === 0) {
		return rest === 1 ? '1 minuut' : `${rest} minuten`;
	}

	return rest === 0 ? `${hours} uur` : `${hours} uur ${rest}`;
};

// Where the shift is: the stand and the staff entrance ("Stand F12 · ingang staff Hal 7").
const formatShiftPlace = (edition: LoadedConEdition): string => [
	edition.settings.stand && `Stand ${edition.settings.stand}`,
	edition.settings.staff_entrance && `ingang staff ${edition.settings.staff_entrance}`,
].filter(Boolean).join(' · ');

// The label above a shift that is still to come: "Jouw shift · over 29 minuten" today, "Morgen · zondag 22 november" on
// the next day, or the weekday and date further on.
const formatShiftLabel = (shift: OwnShift, today: ConEditionDay, now: Date): string => {
	if (shift.day.id === today.id) {
		return shift.startsAt <= now
			? `Nu op de stand · nog ${formatDuration(countMinutesBetween(now, shift.endsAt))}`
			: `Jouw shift · over ${formatDuration(countMinutesBetween(now, shift.startsAt))}`;
	}

	return countDaysBetween(today.day, shift.day.day) === 1 ? `Morgen · ${formatDate(shift.day.date, 'weekdayDay')}` : formatDateTitle(shift.day.date, 'weekdayDay');
};

type DayCardProps = {
	// The con, with its roster and programme.
	edition: LoadedConEdition;
	// The day shown.
	day: ConEditionDay;
	// The heading above it: "Vandaag", or "Morgen · zondag".
	title: string;
	// Whether the screen is a phone: then one item per block, else everyone's stretch in lanes.
	isPhone: boolean;
	// The moment the page shows, as a line on the day.
	now: Date;
	// Whether the viewer may change a part of the programme by pressing it.
	canEdit: boolean;
};

// A day of the con as a calendar, with the programme and who stands on the stand, and the way to the whole roster. The
// event team presses a part of the programme to give it another time.
const DayCard = ({
	edition,
	day,
	title,
	isPhone,
	now,
	canEdit,
}: DayCardProps) => {
	const [openPart, setOpenPart] = useState<Tables<'programme_items'>>();
	const eventId = edition.loaded.event.id;

	return (
		<Card
			title={title}
			link={{
				value: 'Rooster',
				url: buildEventPageUrl(eventId, 'rooster'),
			}}
		>
			<DayCalendar
				{...buildRosterCalendar(edition, day, isPhone ? 'blocks' : 'people', {
					now,
					hasProgramme: true,
					onOpenPart: canEdit ? setOpenPart : undefined,
				})}
			/>
			{openPart && (
				<ProgrammeItemDialog
					eventId={eventId}
					item={openPart}
					days={edition.days}
					hostNames={new Map(edition.staff.flatMap((person) => (person.memberId === undefined ? [] : [[person.memberId, person.name]])))}
					text="De host en wie er dan op de stand staat, horen een nieuwe tijd meteen. De site volgt na een paar minuten."
					onClose={() => setOpenPart(undefined)}
				/>
			)}
		</Card>
	);
};

// The asks that still want something of the viewer, with their block and day: a question they have not answered, until
// the block starts, or that someone else was first, until they have seen it. Whoever stands there by now has nothing left
// to answer.
const findOwnAsks = (edition: LoadedConEdition, now: Date) => edition.shiftAsks.flatMap((ask) => {
	const day = edition.days.find((item) => item.blocks.some((block) => block.id === ask.blockId));
	const block = day?.blocks.find((item) => item.id === ask.blockId);
	const answer = ask.answers.find((item) => item.staffId === edition.ownStaffId);
	const isWaiting = answer !== undefined && answer.canHelp === undefined && !answer.isRead;
	const isStanding = block?.staffIds.includes(edition.ownStaffId ?? -1);

	return day && block && isWaiting && block.startsAt > now && !isStanding
		? [{
			ask,
			block,
			day,
		}]
		: [];
});

export type ConDayProps = {
	// The con of today, which the viewer is on the staff of.
	edition: LoadedConEdition;
	// Today among the con's days.
	today: ConEditionDay;
	// Whether the viewer plans events (edit access to "Evenementen"): then also what to arrange today.
	canEditEvents: boolean;
	// Whether the screen is a phone: then the day shows one item per block.
	isPhone: boolean;
	// The moment the page shows.
	now: Date;
};

/**
 * ConDay is "Start" on a con day, under the greeting: for someone on the con's staff first whether they can fill an
 * open place when the event team asks, then their shift with who stands with them, then the day as a calendar; once
 * their day is done, the shift that is over and the next one, and while the event team has not sent the roster only
 * that. The event team stands at the stand too, whatever their rank: they see the same about their own shift, then what
 * to arrange today and the day, and at the end of it who takes what home for the night and the day after.
 *
 * Once the viewer's day is done, the next day of the con takes today's place below: their next shift, and that day.
 */
const ConDay = ({
	edition,
	today,
	canEditEvents,
	isPhone,
	now,
}: ConDayProps) => {
	// Nobody has a shift until the event team sends the roster it deals out; only the team sees it before.
	const isSent = !isRosterHidden(edition.settings);
	const nextShift = isSent ? findNextOwnShift(edition, now) : undefined;
	const tomorrow = edition.days.find((day) => day.day > today.day);
	const closesAt = today.blocks.at(-1)?.endsAt;
	// For the event team the day is done once the con closes.
	const isClosed = canEditEvents && closesAt !== undefined && now >= closesAt;
	// After their own shift the event team goes on with the day, so for them it is over once the con closes.
	const isDone = isSent && isOwnDayDone(edition, today, now) && (!canEditEvents || isClosed);
	const shownDay = (isDone || isClosed) && tomorrow ? tomorrow : today;
	// Who takes what home is chosen once the con closes, or before that from the list of what to arrange.
	const [isNightOpen, setIsNightOpen] = useState(false);
	const canArrangeNight = canEditEvents && tomorrow !== undefined && edition.packing.length > 0;
	const hasRoster = canEditEvents || isSent;
	const ownAsks = findOwnAsks(edition, now);
	const tasks = canEditEvents ? findConTasks(edition, isPhone) : [];

	if (canArrangeNight && !isClosed && !isNightOpen && !today.nightArrangedAt) {
		tasks.push({
			key: 'night',
			title: 'Vannacht mee naar huis',
			sub: `Kies wie iets meeneemt${closesAt ? ` · voor ${formatDate(closesAt, 'time')}` : ''}`,
			onClick: () => setIsNightOpen(true),
		});
	}

	let dayTitle = 'Vandaag';

	if (shownDay !== today) {
		dayTitle = countDaysBetween(today.day, shownDay.day) === 1 ? `Morgen · ${formatDate(shownDay.date, 'weekday')}` : formatDateTitle(shownDay.date, 'weekday');
	}

	return (
		<Columns className="con-day">
			{ownAsks.map(({ ask, block, day }) => (
				<Column
					key={ask.id}
					span={12}
				>
					<ShiftAskCard
						edition={edition}
						ask={ask}
						block={block}
						day={day}
					/>
				</Column>
			))}

			{isDone && (
				<Column span={12}>
					<DoneShiftCard
						edition={edition}
						today={today}
						hasNextDay={nextShift !== undefined}
					/>
				</Column>
			)}

			{nextShift && (isDone || nextShift.day.id === today.id) && (
				<Column span={12}>
					<ShiftCard
						edition={edition}
						shift={nextShift}
						label={formatShiftLabel(nextShift, today, now)}
						text={formatShiftPlace(edition)}
					>
						{nextShift.day.id === today.id && nextShift.startsAt > now && (
							<ShiftStatus
								edition={edition}
								shift={nextShift}
							/>
						)}
						{edition.settings.convention_id !== null && <ConPracticalRow eventId={edition.loaded.event.id} />}
					</ShiftCard>
				</Column>
			)}

			{canEditEvents && (
				<Column span={12}>
					<Card title="Te regelen vandaag">
						{tasks.length === 0 && <p className="body is-small">Niets te regelen. Alles staat klaar.</p>}
						{tasks.length > 0 && (
							<ul>
								{tasks.map(({ key, ...item }) => (
									<ListItem
										key={key}
										{...item}
										trailingIcon="chevron-right"
									/>
								))}
							</ul>
						)}
					</Card>
				</Column>
			)}

			{canArrangeNight && (isClosed || isNightOpen) && (
				<Column span={12}>
					<PackingNightCard
						edition={edition}
						day={today}
						nextDay={tomorrow}
					/>
				</Column>
			)}

			{!hasRoster && (
				<Column span={12}>
					<Alert {...buildRosterNotice(edition, findContactName(edition))} />
				</Column>
			)}

			{hasRoster && (canEditEvents || !isDone || shownDay !== today) && (
				<Column span={12}>
					<DayCard
						edition={edition}
						day={shownDay}
						title={dayTitle}
						isPhone={isPhone}
						now={now}
						canEdit={canEditEvents}
					/>
				</Column>
			)}
		</Columns>
	);
};

export default ConDay;
