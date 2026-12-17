// ConDay is "Start" on a con day, for someone on the con's staff: the shift is the page. On top the con and how far the
// day is; under it the viewer's shift and today's roster, or for the event team what to arrange and the plan of the day.

import type { ConEditionBlock, ConEditionDay, LoadedConEdition } from '@/data/events/conEdition';
import { useTickTakeHomeItem } from '@/data/events/packing';
import { classNames } from '@/lib/classNames';
import { buildEventPageUrl, buildPackingUrl, buildScannerUrl } from '@/lib/events/buildEventUrls';
import { buildRosterDays, buildStaffDay, findNextOwnShift } from '@/lib/events/calculateRoster';
import type { OwnShift } from '@/lib/events/calculateRoster';
import { findConTasks } from '@/lib/events/findConTasks';
import { isOwnDayDone } from '@/lib/events/isOwnDayDone';
import { countDaysBetween, formatDate, formatTimeOfDay, formatTimeSpan, formatWeekday, getDutchDay } from '@/lib/formatDates';
import { formatList } from '@/lib/formatList';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import DateTile from '@/materials/basics/DateTile/DateTile';
import Media from '@/materials/basics/Media/Media';
import Progress from '@/materials/basics/Progress/Progress';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import FactList from '@/materials/components/FactList/FactList';
import ConPracticalRow from '@/materials/dashboard/events/ConPracticalRow/ConPracticalRow';
import ConTaskList from '@/materials/dashboard/events/ConTaskList/ConTaskList';
import type { ConTask } from '@/materials/dashboard/events/ConTaskList/ConTaskList';
import Roster from '@/materials/dashboard/Roster/Roster';
import Timeline from '@/materials/dashboard/Timeline/Timeline';
import type { TimelineStep } from '@/materials/dashboard/Timeline/Timeline';
import Checkbox from '@/materials/forms/Checkbox/Checkbox';

// What was scanned at the stand today: every card and the cards that were never scanned before, and the same for the
// cards the viewer scanned themselves ("Jij vandaag").
export type TodayScans = {
	// Every card scanned today.
	scanned: number;
	// The cards scanned today that were never scanned before.
	firstTime: number;
	// The cards the viewer scanned today.
	scannedByMe: number;
	// The cards the viewer scanned today that were never scanned before.
	firstTimeByMe: number;
};

// A con whose day is today, with that day and what was scanned so far.
export type ConToday = {
	edition: LoadedConEdition;
	day: ConEditionDay;
	scans: TodayScans;
};

const MINUTE = 60 * 1000;

// How many blocks "Nu op de stand" shows the event team on a phone: the one going on now and the next.
const PHONE_BLOCKS = 2;

// The whole minutes from one moment to the next, rounded up, and never below 0.
const countMinutesBetween = (from: Date, to: Date): number => Math.max(Math.ceil((to.getTime() - from.getTime()) / MINUTE), 0);

// A number of minutes in words: "7 uur en 24 minuten", "20 minuten", "3 uur".
const formatDuration = (minutes: number): string => {
	const hours = Math.floor(minutes / 60);
	const rest = minutes % 60;
	const minuteText = rest === 1 ? '1 minuut' : `${rest} minuten`;

	if (hours === 0) {
		return minuteText;
	}

	if (rest === 0) {
		return `${hours} uur`;
	}

	return `${hours} uur en ${minuteText}`;
};

// When the viewer is back at the stand on a later day of the con: "morgen weer om 10:00", "zondag weer om 12:00".
// Undefined when they have no shift left.
const formatBackAgain = (edition: LoadedConEdition, today: ConEditionDay, now: Date): string | undefined => {
	const shift = findNextOwnShift(edition, now);

	if (!shift || shift.day.id === today.id) {
		return undefined;
	}

	const days = countDaysBetween(today.day, shift.day.day);
	const when = days === 1 ? 'morgen' : formatWeekday(shift.day).toLowerCase();

	return `${when} weer om ${formatDate(shift.startsAt, 'time')}`;
};

// The line under the con's name, and how far the day is: before the doors open, while open, or after closing. The
// day runs from the start of its first block to the end of its last. When the viewer's own day is done, the line says
// how long the stand is still open and when they are back.
const buildDayStatus = (today: ConEditionDay, now: Date, isDone: boolean, backAgain?: string) => {
	const opensAt = today.blocks[0]?.startsAt;
	const closesAt = today.blocks.at(-1)?.endsAt;

	if (!opensAt || !closesAt) {
		return undefined;
	}

	const length = closesAt.getTime() - opensAt.getTime();
	const passed = Math.min(Math.max(now.getTime() - opensAt.getTime(), 0), length);
	let text = `Dicht sinds ${formatTimeOfDay(today.closesAt)}`;

	if (now < opensAt) {
		text = `Over ${formatDuration(countMinutesBetween(now, opensAt))} gaan de deuren open`;
	} else if (now < closesAt && isDone) {
		text = `Nog ${formatDuration(countMinutesBetween(now, closesAt))}`;
	} else if (now < closesAt) {
		text = `Open tot ${formatTimeOfDay(today.closesAt)} · nog ${formatDuration(countMinutesBetween(now, closesAt))}`;
	}

	if (isDone && backAgain) {
		text = `${text} · ${backAgain}`;
	}

	return {
		text,
		value: Math.round(passed / MINUTE),
		max: Math.round(length / MINUTE),
	};
};

type ConDayNumbersProps = {
	// Today's scans.
	scans: TodayScans;
	// How many stand at the stand now, by the roster.
	standingCount: number;
	// Whether the screen is a phone: the second label is shorter then.
	isPhone: boolean;
};

// The numbers we can count, in the hero for the event team: the cards scanned, the first times, who stands there now.
const ConDayNumbers = ({
	scans,
	standingCount,
	isPhone,
}: ConDayNumbersProps) => (
	<ul className="con-day-numbers">
		<li className="con-day-number">
			<Title
				value={String(scans.scanned)}
				size={3}
				element="span"
			/>
			<span className="body is-small con-day-number-label">kaarten gescand</span>
		</li>
		<li className="con-day-number">
			<Title
				value={String(scans.firstTime)}
				size={3}
				element="span"
			/>
			<span className="body is-small con-day-number-label">{isPhone ? 'eerste keer' : 'eerste keer bij de stand'}</span>
		</li>
		<li className="con-day-number">
			<Title
				value={String(standingCount)}
				size={3}
				element="span"
			/>
			<span className="body is-small con-day-number-label">nu op de stand</span>
		</li>
	</ul>
);

// The words above the con's name: which day of the con it is, or that the viewer's day is done.
const formatKicker = (edition: LoadedConEdition, today: ConEditionDay, isDone: boolean): string => {
	const { days } = edition;
	const dayNumber = days.findIndex((day) => day.id === today.id) + 1;

	if (isDone) {
		return days.length > 1 ? `Dag ${dayNumber} zit erop!` : 'De dag zit erop!';
	}

	return days.length > 1 ? `Dag ${dayNumber} van ${days.length} · het is con-dag!` : 'Het is con-dag!';
};

type ConDayHeroArtProps = {
	// The con's photo, tilted behind Amelia. Defaults to none: then Amelia stands alone.
	photoUrl?: string;
};

// Amelia waving beside the hero from a tablet up, with the con's photo tilted behind her when it has one.
const ConDayHeroArt = ({ photoUrl }: ConDayHeroArtProps) => (
	<div className={classNames('con-day-hero-art', photoUrl && 'has-photo')}>
		{photoUrl && (
			<Media
				type="image"
				src={photoUrl}
				alt=""
				ratio="4by3"
				className="con-day-hero-photo"
			/>
		)}
		<Media
			variant="plain"
			src="/media/amelia-zwaait.webp"
			alt=""
			size={160}
			ratio="1by1"
			className="con-day-hero-amelia"
		/>
	</div>
);

type ConDayHeroProps = {
	// The con of today.
	edition: LoadedConEdition;
	// Today among the con's days.
	today: ConEditionDay;
	// Today's scans, for the numbers of the event team.
	scans: TodayScans;
	// Whether the viewer plans events: then the hero shows the numbers we can count.
	canEditEvents: boolean;
	// Whether the screen is a phone: then Amelia stands beside the name, above the numbers, and the con photo stays
	// away.
	isPhone: boolean;
	// Whether the viewer's own day is done: "Dag 1 zit erop!".
	isDone: boolean;
	// The moment the page shows.
	now: Date;
};

// The con of today on top of Start: the date, which day of the con, the place and the stand, the name, how far the day
// is, and for the event team the numbers we can count. Amelia waves beside it; from a tablet up the con's photo stands
// tilted behind her.
const ConDayHero = ({
	edition,
	today,
	scans,
	canEditEvents,
	isPhone,
	isDone,
	now,
}: ConDayHeroProps) => {
	const { loaded, settings } = edition;
	const dayStatus = buildDayStatus(today, now, isDone, formatBackAgain(edition, today, now));
	const blockNow = today.blocks.find((block) => block.hasStarted && !block.isOver);

	return (
		<section
			className="con-day-hero"
			data-colorset="primary"
		>
			<div className="con-day-hero-text">
				<div className="con-day-hero-top">
					<div className="con-day-hero-when">
						<DateTile
							day={formatDate(today.date, 'dayNumber')}
							month={formatDate(today.date, 'shortMonth')}
							weekday={formatWeekday(today, true)}
						/>
						<p className="body is-small con-day-hero-when-text">
							<strong className="con-day-hero-kicker">{formatKicker(edition, today, isDone)}</strong>
							<span>{[loaded.event.place, settings.stand && `stand ${settings.stand}`].filter(Boolean).join(' · ')}</span>
						</p>
					</div>
					<Title value={loaded.event.name} size={2} />
					{dayStatus && (
						<div className="con-day-hero-progress">
							<Progress
								value={dayStatus.value}
								max={dayStatus.max}
								ariaLabel="Hoe ver de dag is"
							/>
							<p className="body is-small con-day-hero-progress-text">{dayStatus.text}</p>
						</div>
					)}
					{isPhone && (
						<Media
							variant="plain"
							src="/media/amelia-zwaait.webp"
							alt=""
							size={160}
							ratio="1by1"
						/>
					)}
				</div>
				{canEditEvents && (
					<ConDayNumbers
						scans={scans}
						standingCount={blockNow?.staffIds.length ?? 0}
						isPhone={isPhone}
					/>
				)}
			</div>
			{!isPhone && <ConDayHeroArt photoUrl={loaded.photoUrl} />}
		</section>
	);
};

type OwnShiftCardProps = {
	// The con of today, for the stand, the staff entrance and the scanner.
	edition: LoadedConEdition;
	// The viewer's shift today, on now or still to come.
	shift: OwnShift;
	// The moment the page shows.
	now: Date;
};

// "Jouw shift": when it is, where the stand and the staff entrance are, whether it is on, the scanner, and for a con
// that is an edition of a convention the way to its "Praktisch" ("Goed om te weten").
const OwnShiftCard = ({
	edition,
	shift,
	now,
}: OwnShiftCardProps) => {
	const { settings, loaded } = edition;
	const isOn = shift.startsAt <= now;

	return (
		<Card>
			<div className="con-day-shift">
				<p className="body is-small con-day-shift-label">
					{isOn ? `Jouw shift · nog ${formatDuration(countMinutesBetween(now, shift.endsAt))}` : `Jouw shift · over ${formatDuration(countMinutesBetween(now, shift.startsAt))}`}
				</p>
				<Title
					value={formatTimeSpan(shift.startsAt, shift.endsAt)}
					size={1}
					element="p"
				/>
				<p className="body is-small con-day-shift-place">
					{[settings.stand && `Stand ${settings.stand}`, settings.staff_entrance && `ingang staff ${settings.staff_entrance}`].filter(Boolean).join(' · ')}
				</p>
				<Tag
					value={isOn ? 'Nu bezig' : `Begint om ${formatDate(shift.startsAt, 'time')}`}
					tone={isOn ? 'good' : 'default'}
					isPill
				/>
				<Button
					value="Kaart scannen"
					icon="camera"
					url={buildScannerUrl(loaded.event.id)}
					isWide
				/>
				{settings.convention_id !== null && <ConPracticalRow eventId={loaded.event.id} />}
			</div>
		</Card>
	);
};

type TakeHomeCardProps = {
	// The con of today, whose loaded data the tick goes into.
	edition: LoadedConEdition;
	// The things the viewer brought, which go home with them.
	items: LoadedConEdition['packing'];
};

// "Mee naar huis" at the end of the viewer's day: the things they brought, to tick once they are back in their bag.
// The tick shows at once and is saved in the background (is_taken_home).
const TakeHomeCard = ({
	edition,
	items,
}: TakeHomeCardProps) => {
	const tickItem = useTickTakeHomeItem(edition.loaded.event.id, edition.loaded.ownMemberId);

	return (
		<Card title="Mee naar huis">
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
		</Card>
	);
};

type OwnDayCardProps = {
	// Today's scans, of which the viewer's own.
	scans: TodayScans;
	// How long the viewer stood at the stand today, in minutes.
	minutes: number;
};

// "Jij vandaag": what the viewer did at the stand today, in numbers we can count.
const OwnDayCard = ({
	scans,
	minutes,
}: OwnDayCardProps) => (
	<Card title="Jij vandaag">
		<FactList
			variant="end-value"
			items={[
				{
					label: 'Kaarten gescand',
					value: String(scans.scannedByMe),
				},
				{
					label: 'Eerste keer bij de stand',
					value: String(scans.firstTimeByMe),
				},
				{
					label: 'Op de stand',
					value: formatDuration(minutes),
				},
			]}
		/>
	</Card>
);

type TasksCardProps = {
	// What to arrange, in the order it shows.
	items: ConTask[];
};

// "Te regelen vandaag": each thing to arrange as a row that leads to where it is arranged, with how many it is about.
const TasksCard = ({ items }: TasksCardProps) => (
	<Card title="Te regelen vandaag">
		{items.length === 0 && <p className="body is-small">Niets te regelen. Alles staat klaar.</p>}
		{items.length > 0 && <ConTaskList items={items} />}
	</Card>
);

// The names of who stands in a block, the viewer first as "Jij": "Jij, Daan en Fleur".
const formatStaffNames = (edition: LoadedConEdition, block: ConEditionBlock | undefined): string | undefined => {
	const people = (block?.staffIds ?? [])
		.map((staffId) => edition.staff.find((person) => person.id === staffId))
		.filter((person) => person !== undefined);
	const sorted = people.toSorted((first, second) => Number(second.isMe) - Number(first.isMe));
	const names = sorted.map((person) => (person.isMe ? 'Jij' : person.name));

	return names.length > 0 ? formatList(names) : undefined;
};

// The step "Opbouw" on the day of the con's setup time, named after whoever stands in the first block. It is "Nu" from
// the setup time and done once the doors open.
const buildSetupStep = (edition: LoadedConEdition, today: ConEditionDay, setupAt: Date, opensAt: Date, now: Date): TimelineStep => {
	const step: TimelineStep = {
		title: `${formatDate(setupAt, 'time')} · Opbouw`,
		sub: formatStaffNames(edition, today.blocks[0]),
		state: 'next',
		icon: 'clock',
	};

	if (now >= opensAt) {
		step.sub = 'Klaar';
		step.state = 'done';
		step.icon = 'success';
	} else if (now >= setupAt) {
		step.sub = 'Nu';
		step.state = 'waiting';
	}

	return step;
};

// The step "Open": "Nu" while the doors are open, done once they close.
const buildOpenStep = (today: ConEditionDay, opensAt: Date, closesAt: Date, now: Date): TimelineStep => {
	const step: TimelineStep = {
		title: `${formatTimeOfDay(today.opensAt)} · Open`,
		state: 'next',
		icon: 'clock',
	};

	if (now >= closesAt) {
		step.sub = 'Klaar';
		step.state = 'done';
		step.icon = 'success';
	} else if (now >= opensAt) {
		step.sub = 'Nu';
		step.state = 'waiting';
	}

	return step;
};

// The step "Dicht en afbouw", named after whoever stands in the last block. It is "Nu" from closing time.
const buildCloseStep = (edition: LoadedConEdition, today: ConEditionDay, closesAt: Date, now: Date): TimelineStep => {
	const step: TimelineStep = {
		title: `${formatTimeOfDay(today.closesAt)} · Dicht en afbouw`,
		sub: formatStaffNames(edition, today.blocks.at(-1)),
		state: 'next',
		icon: 'archive',
	};

	if (now >= closesAt) {
		step.sub = 'Nu';
		step.state = 'waiting';
		step.icon = 'clock';
	}

	return step;
};

// The steps of the day for "De dag": setting up (only on the day of the con's setup time), opening and closing with
// breaking down. A step that is over is done, the one going on is "Nu", one to come names who does it: whoever stands
// in the first block sets up, whoever stands in the last breaks down.
const buildDayPlan = (edition: LoadedConEdition, today: ConEditionDay, now: Date): TimelineStep[] => {
	const opensAt = today.blocks[0]?.startsAt;
	const closesAt = today.blocks.at(-1)?.endsAt;
	const setupAt = edition.settings.setup_at ? new Date(edition.settings.setup_at) : undefined;

	if (!opensAt || !closesAt) {
		return [];
	}

	const steps: TimelineStep[] = [];

	if (setupAt && getDutchDay(setupAt) === today.day) {
		steps.push(buildSetupStep(edition, today, setupAt, opensAt, now));
	}

	steps.push(buildOpenStep(today, opensAt, closesAt, now));
	steps.push(buildCloseStep(edition, today, closesAt, now));

	return steps;
};

type TodayRosterProps = {
	// The con of today, with its staff.
	edition: LoadedConEdition;
	// Today among the con's days.
	today: ConEditionDay;
	// Whether the viewer plans events: the title then names the weekday.
	canEditEvents: boolean;
	// Whether the screen is a phone: for the event team only the blocks of now then, as "Nu op de stand".
	isPhone: boolean;
};

// "Vandaag op de stand": today's roster across the page, with the way to the whole roster. Nothing when no block is
// left to show.
const TodayRoster = ({
	edition,
	today,
	canEditEvents,
	isPhone,
}: TodayRosterProps) => {
	const isShortRoster = canEditEvents && isPhone;
	const rosterBlocks = isShortRoster ? today.blocks.filter((block) => !block.isOver).slice(0, PHONE_BLOCKS) : today.blocks;
	const todayRoster = buildRosterDays({
		...edition,
		days: [{
			...today,
			blocks: rosterBlocks,
		}],
	}, undefined, new Set());
	let rosterTitle = 'Vandaag op de stand';

	if (isShortRoster) {
		rosterTitle = 'Nu op de stand';
	} else if (canEditEvents) {
		rosterTitle = `Vandaag op de stand · ${formatWeekday(today).toLowerCase()}`;
	}

	if (rosterBlocks.length === 0) {
		return null;
	}

	return (
		<Column span={12}>
			<Card
				title={rosterTitle}
				link={{
					value: 'Rooster',
					url: buildEventPageUrl(edition.loaded.event.id, 'rooster'),
				}}
			>
				<Roster
					items={todayRoster.map((day) => ({
						...day,
						title: '',
					}))}
					blockLayout="row"
				/>
			</Card>
		</Column>
	);
};

type DayDoneCardsProps = {
	// The con of today, with what the viewer brought.
	edition: LoadedConEdition;
	// Today among the con's days.
	today: ConEditionDay;
	// Today's scans, for "Jij vandaag".
	scans: TodayScans;
};

// The viewer's day once it is done: what goes home with them, and what they did.
const DayDoneCards = ({
	edition,
	today,
	scans,
}: DayDoneCardsProps) => {
	const ownItems = edition.packing.filter((item) => item.staff_id === edition.ownStaffId);
	const ownMinutes = edition.ownStaffId === undefined ? 0 : buildStaffDay(edition, edition.ownStaffId, today).minutes;

	return (
		<>
			{ownItems.length > 0 && (
				<Column
					span={{
						default: 12,
						desktop: 7,
					}}
				>
					<TakeHomeCard
						edition={edition}
						items={ownItems}
					/>
				</Column>
			)}
			<Column
				span={{
					default: 12,
					desktop: 5,
				}}
			>
				<OwnDayCard
					scans={scans}
					minutes={ownMinutes}
				/>
			</Column>
		</>
	);
};

type EventTeamDayProps = {
	// The con of today, for what to arrange and the plan of the day.
	edition: LoadedConEdition;
	// Today among the con's days.
	today: ConEditionDay;
	// Whether the screen is a phone: what to arrange then comes first.
	isPhone: boolean;
	// The moment the page shows.
	now: Date;
};

// What the event team sees under the roster: what to arrange today, and the plan of the day with the way to the
// packing list.
const EventTeamDay = ({
	edition,
	today,
	isPhone,
	now,
}: EventTeamDayProps) => (
	<>
		<Column
			span={{
				default: 12,
				desktop: 7,
			}}
			className="is-first"
		>
			<TasksCard items={findConTasks(edition, isPhone)} />
		</Column>
		<Column
			span={{
				default: 12,
				desktop: 5,
			}}
		>
			<Card
				title="De dag"
				link={{
					value: 'Meenemen',
					url: buildPackingUrl(edition.loaded.event.id),
				}}
			>
				<Timeline items={buildDayPlan(edition, today, now)} />
			</Card>
		</Column>
	</>
);

export type ConDayProps = {
	// The con of today, which the viewer is on the staff of.
	edition: LoadedConEdition;
	// Today among the con's days.
	today: ConEditionDay;
	// Today's scans, for the numbers of the event team and "Jij vandaag".
	scans: TodayScans;
	// Whether the viewer plans events (edit access to "Evenementen"): then the numbers and what to arrange, instead of
	// their own shift.
	canEditEvents: boolean;
	// Whether the screen is a phone: what to arrange comes first, and the roster shows only the blocks of now.
	isPhone: boolean;
	// The moment the page shows.
	now: Date;
};

// The staff see their shift with the scanner and today's roster, and once their day is done what goes home and what
// they did. The event team sees the numbers we can count (cards scanned, first times, who stands there by the roster),
// the roster, what to arrange today and the plan of the day.
const ConDay = ({
	edition,
	today,
	scans,
	canEditEvents,
	isPhone,
	now,
}: ConDayProps) => {
	const isDone = !canEditEvents && isOwnDayDone(edition, today, now);
	const nextShift = findNextOwnShift(edition, now);
	// The viewer's own shift, when it is today and their day is not done yet; the event team sees no shift of its own.
	const shiftToday = !isDone && !canEditEvents && nextShift?.day.id === today.id ? nextShift : undefined;

	return (
		<Columns className="con-day">
			<Column
				span={12}
				className="con-day-hero-column"
			>
				<ConDayHero
					edition={edition}
					today={today}
					scans={scans}
					canEditEvents={canEditEvents}
					isPhone={isPhone}
					isDone={isDone}
					now={now}
				/>
			</Column>

			{isDone && (
				<DayDoneCards
					edition={edition}
					today={today}
					scans={scans}
				/>
			)}

			{shiftToday && (
				<Column
					span={{
						default: 12,
						desktop: 7,
					}}
				>
					<OwnShiftCard
						edition={edition}
						shift={shiftToday}
						now={now}
					/>
				</Column>
			)}

			{!isDone && (
				<TodayRoster
					edition={edition}
					today={today}
					canEditEvents={canEditEvents}
					isPhone={isPhone}
				/>
			)}

			{canEditEvents && (
				<EventTeamDay
					edition={edition}
					today={today}
					isPhone={isPhone}
					now={now}
				/>
			)}
		</Columns>
	);
};

export default ConDay;
