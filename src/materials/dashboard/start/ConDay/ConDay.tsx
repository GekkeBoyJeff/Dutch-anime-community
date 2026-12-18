// ConDay is "Start" on a con day, under the greeting: for someone on the con's staff first whether they can fill an open
// place when the event team asks, then their shift with who stands with
// them, then the day as a calendar; once their day is done, the shift that is over and the next one, and while the event
// team has not sent the roster only that. The event team sees what to arrange today, then the day, and at the end of it
// who takes what home for the night and the day after.

import { useState } from 'react';

import { useReportLate } from '@/data/events/conDay';
import type { ConEditionDay, ConEditionStaff, LoadedConEdition } from '@/data/events/conEdition';
import { useTickTakeHomeItem } from '@/data/events/packing';
import { useRequestWithdrawal } from '@/data/events/roster';
import { buildEventPageUrl } from '@/lib/events/buildEventUrls';
import { buildRosterCalendar } from '@/lib/events/buildRosterCalendar';
import { buildRosterNotice } from '@/lib/events/buildRosterNotice';
import { buildStaffDay, findLateArrival, findNextOwnShift, isRosterHidden } from '@/lib/events/calculateRoster';
import type { OwnShift } from '@/lib/events/calculateRoster';
import { findContactName } from '@/lib/events/findContactName';
import { findConTasks } from '@/lib/events/findConTasks';
import { isOwnDayDone } from '@/lib/events/isOwnDayDone';
import { countDaysBetween, formatDate, formatTimeOfDay, formatTimeSpan, formatWeekday } from '@/lib/formatDates';
import { formatList } from '@/lib/formatList';
import { getFirstName } from '@/lib/members/getFirstName';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import ListItem from '@/materials/basics/ListItem/ListItem';
import Title from '@/materials/basics/Title/Title';
import AvatarStack from '@/materials/components/AvatarStack/AvatarStack';
import Card from '@/materials/components/Card/Card';
import DayCalendar from '@/materials/dashboard/DayCalendar/DayCalendar';
import ConPracticalRow from '@/materials/dashboard/events/ConPracticalRow/ConPracticalRow';
import ConTaskList from '@/materials/dashboard/events/ConTaskList/ConTaskList';
import ProgrammeItemDialog from '@/materials/dashboard/events/ProgrammeItemDialog/ProgrammeItemDialog';
import RosterNotice from '@/materials/dashboard/events/RosterNotice/RosterNotice';
import LateDialog from '@/materials/dashboard/start/LateDialog/LateDialog';
import NightCard from '@/materials/dashboard/start/NightCard/NightCard';
import ShiftAskCard from '@/materials/dashboard/start/ShiftAskCard/ShiftAskCard';
import Checkbox from '@/materials/forms/Checkbox/Checkbox';
import type { Tables } from '@/types/database.types';

const MINUTE = 60 * 1000;

// The whole minutes from one moment to the next, rounded up, and never below 0.
const countMinutesBetween = (from: Date, to: Date): number => Math.max(Math.ceil((to.getTime() - from.getTime()) / MINUTE), 0);

// A number of minutes in words: "2 uur 55", "29 minuten", "3 uur".
const formatDuration = (minutes: number): string => {
	const hours = Math.floor(minutes / 60);
	const rest = minutes % 60;

	if (hours === 0) {
		return rest === 1 ? '1 minuut' : `${rest} minuten`;
	}

	return rest === 0 ? `${hours} uur` : `${hours} uur ${rest}`;
};

// The staff who stand in the viewer's shift besides them, and when each first joins it.
const findShiftCompany = (edition: LoadedConEdition, shift: OwnShift) => {
	const company: { person: ConEditionStaff; joinsAt: Date }[] = [];

	for (const block of shift.day.blocks) {
		if (block.startsAt < shift.startsAt || block.endsAt > shift.endsAt) {
			continue;
		}

		for (const staffId of block.staffIds) {
			const person = edition.staff.find((item) => item.id === staffId);

			if (person && !person.isMe && !company.some((item) => item.person.id === staffId)) {
				company.push({
					person,
					joinsAt: block.startsAt,
				});
			}
		}
	}

	return company;
};

// Who stands with the viewer, as a sentence: "Met Fleur, Sem en Yuki. Om 12:00 komen Robin en Eva erbij." Once the
// shift is over everyone is named at once. Undefined when the viewer stands alone.
const formatShiftCompany = (edition: LoadedConEdition, shift: OwnShift, isOver: boolean): string | undefined => {
	const company = findShiftCompany(edition, shift);
	const firstNames = (people: typeof company) => formatList(people.map((item) => getFirstName(item.person.name)));

	if (company.length === 0) {
		return undefined;
	}

	if (isOver) {
		return `Met ${firstNames(company)}`;
	}

	const fromStart = company.filter((item) => item.joinsAt.getTime() === shift.startsAt.getTime());
	const later = company.filter((item) => item.joinsAt.getTime() !== shift.startsAt.getTime());
	const sentences = fromStart.length > 0 ? [`Met ${firstNames(fromStart)}.`] : [];
	const joinTimes = [...new Set(later.map((item) => item.joinsAt.getTime()))];

	for (const joinTime of joinTimes) {
		const joining = later.filter((item) => item.joinsAt.getTime() === joinTime);

		sentences.push(`Om ${formatDate(new Date(joinTime), 'time')} ${joining.length === 1 ? 'komt' : 'komen'} ${firstNames(joining)} erbij.`);
	}

	return sentences.join(' ');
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

	const date = formatDate(shift.day.date, 'weekdayDay');

	return countDaysBetween(today.day, shift.day.day) === 1 ? `Morgen · ${date}` : date.charAt(0).toUpperCase() + date.slice(1);
};

type ShiftStatusProps = {
	// The con, for what the viewer said about their shift and who hears it.
	edition: LoadedConEdition;
	// The viewer's shift, which starts later today.
	shift: OwnShift;
};

// Before a shift of today starts: "Ik ben later", or once that is said from when they are there with "Aanpassen", or
// that they asked out of it. Its dialog saves from here.
const ShiftStatus = ({
	edition,
	shift,
}: ShiftStatusProps) => {
	const reportLate = useReportLate();
	const requestWithdrawal = useRequestWithdrawal();
	const [isLateOpen, setIsLateOpen] = useState(false);
	const ownId = edition.ownStaffId ?? -1;
	const contactName = findContactName(edition);
	const late = findLateArrival(edition, ownId, shift.startsAt);
	const request = edition.withdrawals.find((item) => (
		item.staff_id === ownId && new Date(item.starts_at) < shift.endsAt && new Date(item.ends_at) > shift.startsAt
	));
	const handleSent = () => setIsLateOpen(false);

	if (request) {
		return <p className="body is-small con-day-shift-note">{`Je vroeg eruit. Je krijgt een melding zodra ${contactName} beslist; tot dan sta je erop.`}</p>;
	}

	return (
		<>
			{!late && (
				<Button
					variant="outline"
					value="Ik ben later"
					isWide
					onClick={() => setIsLateOpen(true)}
				/>
			)}
			{late && (
				<div className="con-day-shift-late">
					<div>
						<p className="body con-day-shift-arrival">{`Rond ${formatDate(late.arrivesAt, 'time')}`}</p>
						<p className="body is-small con-day-shift-note">{`Gemeld om ${formatDate(late.saidAt, 'time')} aan ${contactName}`}</p>
					</div>
					<Button
						variant="outline"
						value="Aanpassen"
						onClick={() => setIsLateOpen(true)}
					/>
				</div>
			)}
			{isLateOpen && (
				<LateDialog
					shift={shift}
					isLate={late !== undefined}
					contactName={contactName}
					isPending={reportLate.isPending || requestWithdrawal.isPending}
					onReport={(arrivesAt, note) => reportLate.mutate({
						eventId: edition.loaded.event.id,
						shiftStartsAt: shift.startsAt,
						arrivesAt,
						note: note.trim() || undefined,
						contactName: contactName.charAt(0).toUpperCase() + contactName.slice(1),
					}, { onSuccess: handleSent })}
					onAskOut={(reason) => requestWithdrawal.mutate({
						// This shift, and a later one on the same day.
						blockIds: shift.day.blocks.filter((block) => block.startsAt >= shift.startsAt && block.staffIds.includes(ownId)).map((block) => block.id),
						reason: reason.trim() || undefined,
						contactName,
					}, { onSuccess: handleSent })}
					onClose={() => setIsLateOpen(false)}
				/>
			)}
		</>
	);
};

type ShiftCardProps = {
	// The con, for its stand, its staff and its "Praktisch".
	edition: LoadedConEdition;
	// The viewer's shift that is on now or still to come.
	shift: OwnShift;
	// Today among the con's days.
	today: ConEditionDay;
	// The moment the page shows.
	now: Date;
};

// The viewer's shift on light yellow: when it starts or how long it still runs, its times, where, who stands with them,
// today until it starts "Ik ben later", and for a con that is an edition of a convention the way to its "Praktisch" ("Goed om te weten").
const ShiftCard = ({
	edition,
	shift,
	today,
	now,
}: ShiftCardProps) => {
	const company = findShiftCompany(edition, shift);
	const companyText = formatShiftCompany(edition, shift, false);

	return (
		<section
			className="con-day-shift"
			data-colorset="primary"
		>
			<p className="body is-small con-day-shift-label">{formatShiftLabel(shift, today, now)}</p>
			<Title
				value={formatTimeSpan(shift.startsAt, shift.endsAt)}
				size={1}
				element="p"
			/>
			<p className="body is-small con-day-shift-place">{formatShiftPlace(edition)}</p>
			{companyText && (
				<AvatarStack
					items={company.map((item) => ({ src: item.person.avatarUrl }))}
					value={companyText}
				/>
			)}
			{shift.day.id === today.id && shift.startsAt > now && (
				<ShiftStatus
					edition={edition}
					shift={shift}
				/>
			)}
			{edition.settings.convention_id !== null && <ConPracticalRow eventId={edition.loaded.event.id} />}
		</section>
	);
};

type TakeHomeListProps = {
	// The con of today, whose loaded data the tick goes into.
	edition: LoadedConEdition;
	// The things the viewer brought, which go home with them.
	items: LoadedConEdition['packing'];
};

// What goes home with the viewer at the end of their day, to tick once it is back in their bag. The tick shows at once
// and is saved in the background (is_taken_home).
const TakeHomeList = ({
	edition,
	items,
}: TakeHomeListProps) => {
	const tickItem = useTickTakeHomeItem(edition.loaded.event.id, edition.loaded.ownMemberId);

	return (
		<div className="con-day-take-home">
			<p className="body is-small con-day-take-home-title">Mee naar huis</p>
			{items.map((item) => (
				<Checkbox
					key={item.id}
					variant="row"
					label={item.name}
					description="Bij jou"
					checked={item.is_taken_home}
					onCheckedChange={(checked) => tickItem.mutate({
						itemId: item.id,
						isTakenHome: checked,
					})}
				/>
			))}
		</div>
	);
};

type DoneShiftCardProps = {
	// The con of today, with its staff and what the viewer brought.
	edition: LoadedConEdition;
	// Today among the con's days.
	today: ConEditionDay;
	// Whether the viewer is back on a later day of the con: then the stand stays with their things in it.
	hasNextDay: boolean;
};

type TonightListProps = {
	// The con, for who brought each thing.
	edition: LoadedConEdition;
	// What the viewer takes home tonight.
	items: LoadedConEdition['packing'];
	// The con's next day, when it has to be back.
	nextDay: ConEditionDay;
};

// What the viewer takes home tonight because it cannot stay at the stand, with whose it is and when it has to be back.
const TonightList = ({
	edition,
	items,
	nextDay,
}: TonightListProps) => (
	<div className="con-day-take-home">
		<p className="body is-small con-day-take-home-title">Neem vannacht mee</p>
		{items.map((item) => {
			const owner = edition.staff.find((person) => person.id === item.staff_id);
			const back = `${formatWeekday(nextDay).toLowerCase()} ${formatTimeOfDay(nextDay.opensAt)} terug`;

			return (
				<ListItem
					key={item.id}
					variant="quiet"
					icon="box"
					title={item.name}
					sub={[owner && !owner.isMe && `Van ${getFirstName(owner.name)}`, back].filter(Boolean).join(' · ')}
				/>
			);
		})}
	</div>
);

// The viewer's shift once it is over: its times, the day and the stand, who stood with them, and what goes home with
// them: what they take for the night, on their last day their own things, or that nothing does.
const DoneShiftCard = ({
	edition,
	today,
	hasNextDay,
}: DoneShiftCardProps) => {
	const ownDay = buildStaffDay(edition, edition.ownStaffId ?? -1, today);
	const first = ownDay.stretches[0];
	const last = ownDay.stretches.at(-1);
	const nextDay = edition.days.find((day) => day.day > today.day);
	const tonightIds = edition.packingNights.filter((night) => night.day_id === today.id && night.staff_id === edition.ownStaffId).map((night) => night.item_id);
	const tonightItems = edition.packing.filter((item) => tonightIds.includes(item.id));
	// Whoever is back on a later day leaves their own things at the stand until then.
	const ownItems = hasNextDay ? [] : edition.packing.filter((item) => item.staff_id === edition.ownStaffId);

	if (!first || !last) {
		return null;
	}

	const shift: OwnShift = {
		day: today,
		startsAt: first.startsAt,
		endsAt: last.endsAt,
	};
	const company = findShiftCompany(edition, shift);
	const companyText = formatShiftCompany(edition, shift, true);
	let nothingText = 'Niets mee naar huis.';

	if (hasNextDay && nextDay) {
		nothingText = today.nightArrangedAt
			? `Niets mee naar huis. De stand blijft staan tot ${formatWeekday(nextDay).toLowerCase()}, met jouw spullen erin.`
			: `De stand blijft staan tot ${formatWeekday(nextDay).toLowerCase()}, met jouw spullen erin. Moet er iets mee naar huis, dan krijg je een melding.`;
	}

	return (
		<section
			className="con-day-shift is-done"
			data-colorset="light"
		>
			<p className="body is-small con-day-shift-label">Je shift zit erop · dank je!</p>
			<Title
				value={ownDay.text}
				size={1}
				element="p"
			/>
			<p className="body is-small con-day-shift-place">{[formatWeekday(today), edition.settings.stand && `Stand ${edition.settings.stand}`].filter(Boolean).join(' · ')}</p>
			{companyText && (
				<AvatarStack
					items={company.map((item) => ({ src: item.person.avatarUrl }))}
					value={companyText}
				/>
			)}
			{tonightItems.length > 0 && nextDay && (
				<TonightList
					edition={edition}
					items={tonightItems}
					nextDay={nextDay}
				/>
			)}
			{ownItems.length > 0 && (
				<TakeHomeList
					edition={edition}
					items={ownItems}
				/>
			)}
			{ownItems.length === 0 && tonightItems.length === 0 && <p className="body is-small con-day-shift-note">{nothingText}</p>}
		</section>
	);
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
// the block starts, or that someone else was first, until they have seen it.
const findOwnAsks = (edition: LoadedConEdition, now: Date) => edition.shiftAsks.flatMap((ask) => {
	const day = edition.days.find((item) => item.blocks.some((block) => block.id === ask.blockId));
	const block = day?.blocks.find((item) => item.id === ask.blockId);
	const answer = ask.answers.find((item) => item.staffId === edition.ownStaffId);
	const isWaiting = answer !== undefined && answer.canHelp === undefined && !answer.isRead;

	return day && block && isWaiting && block.startsAt > now && ask.filledBy !== edition.ownStaffId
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
	// Whether the viewer plans events (edit access to "Evenementen"): then what to arrange today, instead of their own
	// shift.
	canEditEvents: boolean;
	// Whether the screen is a phone: then the day shows one item per block.
	isPhone: boolean;
	// The moment the page shows.
	now: Date;
};

// Once the viewer's day is done, the next day of the con takes today's place below: their next shift, and that day.
const ConDay = ({
	edition,
	today,
	canEditEvents,
	isPhone,
	now,
}: ConDayProps) => {
	const isDone = !canEditEvents && isOwnDayDone(edition, today, now);
	const nextShift = canEditEvents ? undefined : findNextOwnShift(edition, now);
	const tomorrow = edition.days.find((day) => day.day > today.day);
	const closesAt = today.blocks.at(-1)?.endsAt;
	// For the event team the day is done once the con closes.
	const isClosed = canEditEvents && closesAt !== undefined && now >= closesAt;
	const shownDay = (isDone || isClosed) && tomorrow ? tomorrow : today;
	// Who takes what home is chosen once the con closes, or before that from the list of what to arrange.
	const [isNightOpen, setIsNightOpen] = useState(false);
	const canArrangeNight = canEditEvents && tomorrow !== undefined && edition.packing.length > 0;
	// The staff has no roster to see until the event team sends the one it deals out.
	const hasRoster = canEditEvents || !isRosterHidden(edition.settings);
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
		dayTitle = countDaysBetween(today.day, shownDay.day) === 1 ? `Morgen · ${formatWeekday(shownDay).toLowerCase()}` : formatWeekday(shownDay);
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
						today={today}
						now={now}
					/>
				</Column>
			)}

			{canEditEvents && (
				<Column span={12}>
					<Card title="Te regelen vandaag">
						{tasks.length === 0 && <p className="body is-small">Niets te regelen. Alles staat klaar.</p>}
						{tasks.length > 0 && <ConTaskList items={tasks} />}
					</Card>
				</Column>
			)}

			{canArrangeNight && (isClosed || isNightOpen) && (
				<Column span={12}>
					<NightCard
						edition={edition}
						day={today}
						nextDay={tomorrow}
					/>
				</Column>
			)}

			{!hasRoster && (
				<Column span={12}>
					<RosterNotice {...buildRosterNotice(edition, findContactName(edition))} />
				</Column>
			)}

			{hasRoster && (!isDone || shownDay !== today) && (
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
