import { useState } from 'react';

import { classNames } from '@/lib/classNames';
import {
	getDutchDay,
	findRosterGaps,
	findNextOwnShift,
	buildPackingUrl,
	buildRosterDays,
	buildRosterUrl,
	buildScannerUrl,
	countShortBy,
	buildStaffDay,
	formatTimeSpan,
	formatWeekday,
} from '@/lib/loadConvention';
import type { ConventionBlock, ConventionDay, LoadedConvention, OwnShift } from '@/lib/loadConvention';
import { getSupabase } from '@/lib/supabase';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import DateTile from '@/materials/basics/DateTile/DateTile';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Link from '@/materials/basics/Link/Link';
import Media from '@/materials/basics/Media/Media';
import Progress from '@/materials/basics/Progress/Progress';
import Tag from '@/materials/basics/Tag/Tag';
import Card from '@/materials/components/Card/Card';
import { notify } from '@/materials/components/Notification/Notification';
import Roster from '@/materials/dashboard/Roster/Roster';
import Timeline from '@/materials/dashboard/Timeline/Timeline';
import type { TimelineStep } from '@/materials/dashboard/Timeline/Timeline';
import Checkbox from '@/materials/forms/Checkbox/Checkbox';

import './ConDay.scss';

// "Start" on a con day, for someone on the con's staff: the shift is the page. On top the con and how far the day is;
// under it the viewer's shift and today's roster, or for the event team what to arrange and the plan of the day.

// What was scanned at the stand today: every card and the cards that were never scanned before, and the same for the
// cards the viewer scanned themselves ("Jij vandaag").
export type TodayScans = {
	scanned: number;
	firstTime: number;
	scannedByMe: number;
	firstTimeByMe: number;
};

// Every date and time of a con is Dutch time, wherever the browser is.
const SHORT_MONTH_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	month: 'short',
	timeZone: 'Europe/Amsterdam',
});

const WEEKDAY_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	weekday: 'long',
	timeZone: 'Europe/Amsterdam',
});

const TIME_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	hour: '2-digit',
	minute: '2-digit',
	timeZone: 'Europe/Amsterdam',
});

// "8:30", as the day plan writes the time of setting up.
const SHORT_TIME_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	hour: 'numeric',
	minute: '2-digit',
	timeZone: 'Europe/Amsterdam',
});

const ASKED_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'long',
	timeZone: 'Europe/Amsterdam',
});

const LIST_FORMAT = new Intl.ListFormat('nl', { type: 'conjunction' });

const MINUTE = 60 * 1000;

const DAY = 24 * 60 * MINUTE;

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

// Whether the viewer stood at the stand today and every one of their shifts today is over: then Start says "Goed
// gedaan" and shows what goes home instead of the roster.
export const isOwnDayDone = (convention: LoadedConvention, today: ConventionDay, now: Date): boolean => {
	if (convention.ownStaffId === undefined) {
		return false;
	}

	const lastStretch = buildStaffDay(convention, convention.ownStaffId, today).stretches.at(-1);

	return lastStretch !== undefined && lastStretch.endsAt <= now;
};

// When the viewer is back at the stand on a later day of the con: "morgen weer om 10:00", "zondag weer om 12:00".
// Undefined when they have no shift left. Both dates are written "2026-11-21", which Date reads as midnight, so the
// difference is a whole number of days.
const formatBackAgain = (convention: LoadedConvention, today: ConventionDay, now: Date): string | undefined => {
	const shift = findNextOwnShift(convention, now);

	if (!shift || shift.day.id === today.id) {
		return undefined;
	}

	const days = Math.round((Date.parse(shift.day.day) - Date.parse(today.day)) / DAY);
	const when = days === 1 ? 'morgen' : formatWeekday(shift.day).toLowerCase();

	return `${when} weer om ${TIME_FORMAT.format(shift.startsAt)}`;
};

// When someone asked to get out of the roster: "vandaag", "gisteren" or "op 18 november".
const formatAskedWhen = (createdAt: string, today: ConventionDay): string => {
	const asked = new Date(createdAt);
	const yesterday = new Date(`${today.day}T12:00:00`);

	yesterday.setDate(yesterday.getDate() - 1);

	if (getDutchDay(asked) === today.day) {
		return 'vandaag';
	}

	if (getDutchDay(asked) === getDutchDay(yesterday)) {
		return 'gisteren';
	}

	return `op ${ASKED_FORMAT.format(asked)}`;
};

// The line under the con's name, and how far the day is: before the doors open, while open, or after closing. The
// day runs from the start of its first block to the end of its last. When the viewer's own day is done, the line says
// how long the stand is still open and when they are back.
const buildDayStatus = (today: ConventionDay, now: Date, isDone: boolean, backAgain?: string) => {
	const opensAt = today.blocks[0]?.startsAt;
	const closesAt = today.blocks.at(-1)?.endsAt;

	if (!opensAt || !closesAt) {
		return undefined;
	}

	const length = closesAt.getTime() - opensAt.getTime();
	const passed = Math.min(Math.max(now.getTime() - opensAt.getTime(), 0), length);
	let text = `Dicht sinds ${today.closesAt}`;

	if (now < opensAt) {
		text = `Over ${formatDuration(countMinutesBetween(now, opensAt))} gaan de deuren open`;
	} else if (now < closesAt && isDone) {
		text = `Nog ${formatDuration(countMinutesBetween(now, closesAt))}`;
	} else if (now < closesAt) {
		text = `Open tot ${today.closesAt} · nog ${formatDuration(countMinutesBetween(now, closesAt))}`;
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

type ConHeroProps = {
	// The con of today.
	convention: LoadedConvention;
	// Today among the con's days.
	today: ConventionDay;
	// Today's scans, for the numbers of the event team.
	scans: TodayScans;
	// Whether the viewer plans events: then the hero shows the numbers we can count.
	isEventTeam: boolean;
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
const ConHero = ({
	convention,
	today,
	scans,
	isEventTeam,
	isPhone,
	isDone,
	now,
}: ConHeroProps) => {
	const { loaded, settings, days } = convention;
	const dayNumber = days.findIndex((day) => day.id === today.id) + 1;
	const dayStatus = buildDayStatus(today, now, isDone, formatBackAgain(convention, today, now));
	const blockNow = today.blocks.find((block) => block.hasStarted && !block.isOver);
	let kicker = days.length > 1 ? `Dag ${dayNumber} van ${days.length} · het is con-dag!` : 'Het is con-dag!';

	if (isDone) {
		kicker = days.length > 1 ? `Dag ${dayNumber} zit erop!` : 'De dag zit erop!';
	}

	return (
		<section
			className="con-day-hero"
			data-colorset="primary"
		>
			<div className="con-day-hero-text">
				<div className="con-day-hero-top">
					<div className="con-day-hero-when">
						<DateTile
							day={String(today.date.getDate())}
							month={SHORT_MONTH_FORMAT.format(today.date).replace('.', '')}
							weekday={formatWeekday(today, true)}
						/>
						<p className="body is-small">
							<strong className="con-day-hero-kicker">{kicker}</strong>
							<span>{[loaded.event.place, settings.stand && `stand ${settings.stand}`].filter(Boolean).join(' · ')}</span>
						</p>
					</div>
					<h2 className="title is-h2">{loaded.event.name}</h2>
					{dayStatus && (
						<div className="con-day-hero-progress">
							<Progress
								value={dayStatus.value}
								max={dayStatus.max}
								ariaLabel="Hoe ver de dag is"
							/>
							<p className="body is-small">{dayStatus.text}</p>
						</div>
					)}
					{isPhone && (
						<Media
							variant="plain"
							src="/media/amelia-zwaait.webp"
							alt=""
							size={160}
							ratio="1by1"
							className="con-day-hero-amelia"
						/>
					)}
				</div>
				{isEventTeam && (
					<ul className="con-day-numbers">
						<li>
							<span className="title is-h3">{scans.scanned}</span>
							<span className="body is-small">kaarten gescand</span>
						</li>
						<li>
							<span className="title is-h3">{scans.firstTime}</span>
							<span className="body is-small">{isPhone ? 'eerste keer' : 'eerste keer bij de stand'}</span>
						</li>
						<li>
							<span className="title is-h3">{blockNow?.staffIds.length ?? 0}</span>
							<span className="body is-small">nu op de stand</span>
						</li>
					</ul>
				)}
			</div>
			{!isPhone && (
				<div className={classNames('con-day-hero-art', loaded.photoUrl && 'has-photo')}>
					{loaded.photoUrl && (
						<Media
							type="image"
							src={loaded.photoUrl}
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
			)}
		</section>
	);
};

type OwnShiftCardProps = {
	// The con of today, for the stand, the staff entrance and the scanner.
	convention: LoadedConvention;
	// The viewer's shift today, on now or still to come.
	shift: OwnShift;
	// The moment the page shows.
	now: Date;
};

// "Jouw shift": when it is, where the stand and the staff entrance are, whether it is on, and the scanner.
const OwnShiftCard = ({
	convention,
	shift,
	now,
}: OwnShiftCardProps) => {
	const { settings, loaded } = convention;
	const isOn = shift.startsAt <= now;

	return (
		<Card>
			<div className="con-day-shift">
				<p className="body is-small con-day-shift-label">
					{isOn ? `Jouw shift · nog ${formatDuration(countMinutesBetween(now, shift.endsAt))}` : `Jouw shift · over ${formatDuration(countMinutesBetween(now, shift.startsAt))}`}
				</p>
				<p className="title is-h1">{formatTimeSpan(shift.startsAt, shift.endsAt)}</p>
				<p className="body is-small con-day-shift-place">
					{[settings.stand && `Stand ${settings.stand}`, settings.staff_entrance && `ingang staff ${settings.staff_entrance}`].filter(Boolean).join(' · ')}
				</p>
				<Tag
					value={isOn ? 'Nu bezig' : `Begint om ${TIME_FORMAT.format(shift.startsAt)}`}
					tone={isOn ? 'good' : 'default'}
					isPill
				/>
				<Button
					value="Kaart scannen"
					icon="camera"
					url={buildScannerUrl(loaded.event.id)}
					isWide
				/>
			</div>
		</Card>
	);
};

type TakeHomeCardProps = {
	// The things the viewer brought, which go home with them.
	items: LoadedConvention['packing'];
};

// "Mee naar huis" at the end of the viewer's day: the things they brought, to tick once they are back in their bag.
// The tick shows at once and is saved in the background (is_taken_home); only who brings a thing may tick it (RLS on
// packing_list), so a failure puts the tick back.
const TakeHomeCard = ({ items }: TakeHomeCardProps) => {
	const [takenHome, setTakenHome] = useState(() => new Set(items.filter((item) => item.is_taken_home).map((item) => item.id)));

	const handleTick = async (itemId: number, isTakenHome: boolean) => {
		const before = takenHome;
		const after = new Set(takenHome);

		if (isTakenHome) {
			after.add(itemId);
		} else {
			after.delete(itemId);
		}

		setTakenHome(after);

		const { error } = await getSupabase().from('packing_list').update({ is_taken_home: isTakenHome }).eq('id', itemId);

		if (error) {
			setTakenHome(before);
			notify({
				title: 'Afvinken lukte niet. Probeer het opnieuw.',
				type: 'error',
			});
		}
	};

	return (
		<Card
			header={<h2 className="title is-h4">Mee naar huis</h2>}
			className="con-day-home"
		>
			{items.map((item) => (
				<Checkbox
					key={item.id}
					variant="row"
					label={item.name}
					description="Bij jou"
					checked={takenHome.has(item.id)}
					onCheckedChange={(checked) => handleTick(item.id, checked)}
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
	<Card header={<h2 className="title is-h4">Jij vandaag</h2>}>
		<dl className="con-day-own">
			<div>
				<dt>Kaarten gescand</dt>
				<dd>{scans.scannedByMe}</dd>
			</div>
			<div>
				<dt>Eerste keer bij de stand</dt>
				<dd>{scans.firstTimeByMe}</dd>
			</div>
			<div>
				<dt>Op de stand</dt>
				<dd>{formatDuration(minutes)}</dd>
			</div>
		</dl>
	</Card>
);

// One thing the event team should arrange, as a row of "Te regelen vandaag".
type ConDayTask = {
	key: string;
	title: string;
	sub: string;
	icon: IconName;
	// The colour of the square behind the icon: a request purple, a gap red, the packing plain.
	tone: 'purple' | 'red' | 'plain';
	url: string;
	// How many it is about, in a badge: people asking or short. Left out when the row names its one thing.
	count?: number;
};

// What the event team should arrange: requests "Ik kan toch niet", gaps in the roster and things not packed yet. On a
// phone a request leaves out when it was asked, so the row stays short.
const buildTasks = (convention: LoadedConvention, today: ConventionDay, isPhone: boolean): ConDayTask[] => {
	const eventId = convention.loaded.event.id;
	const tasks: ConDayTask[] = [];

	for (const request of convention.withdrawals) {
		const person = convention.staff.find((item) => item.id === request.staff_id);
		const startsAt = new Date(request.starts_at);
		const timeSpan = formatTimeSpan(startsAt, new Date(request.ends_at));

		tasks.push({
			key: `request-${request.id}`,
			title: `${person?.name ?? 'Iemand'} kan ${WEEKDAY_FORMAT.format(startsAt)} toch niet`,
			sub: isPhone ? timeSpan : `${timeSpan} · gevraagd ${formatAskedWhen(request.created_at, today)}`,
			icon: 'rotate',
			tone: 'purple',
			url: buildRosterUrl(eventId),
			count: 1,
		});
	}

	for (const block of findRosterGaps(convention)) {
		const day = convention.days.find((item) => item.id === block.dayId);
		const shortBy = countShortBy(block, convention.settings);

		tasks.push({
			key: `gap-${block.id}`,
			title: 'Gat in het rooster',
			sub: `${day ? formatWeekday(day) : ''} ${formatTimeSpan(block.startsAt, block.endsAt)} · ${shortBy} tekort`,
			icon: 'users',
			tone: 'red',
			url: buildRosterUrl(eventId),
			count: shortBy,
		});
	}

	const unpacked = convention.packing.filter((item) => !item.is_packed);

	if (unpacked.length === 1) {
		tasks.push({
			key: 'packing',
			title: 'Meenemen',
			sub: `${unpacked[0]?.name} nog niet ingepakt`,
			icon: 'list',
			tone: 'plain',
			url: buildPackingUrl(eventId),
		});
	}

	if (unpacked.length > 1) {
		tasks.push({
			key: 'packing',
			title: 'Meenemen',
			sub: `${unpacked.length} dingen nog niet ingepakt`,
			icon: 'list',
			tone: 'plain',
			url: buildPackingUrl(eventId),
			count: unpacked.length,
		});
	}

	return tasks;
};

type TasksCardProps = {
	// What to arrange, in the order it shows.
	items: ConDayTask[];
};

// "Te regelen vandaag": each thing to arrange as a row that leads to where it is arranged, with how many it is about.
const TasksCard = ({ items }: TasksCardProps) => (
	<Card header={<h2 className="title is-h4">Te regelen vandaag</h2>}>
		{items.length === 0 && <p className="body is-small">Niets te regelen. Alles staat klaar.</p>}
		{items.length > 0 && (
			<ul className="con-day-tasks">
				{items.map((task) => (
					<li key={task.key}>
						<Interactive
							url={task.url}
							className="con-day-task"
						>
							<span className={`con-day-task-icon is-${task.tone}`}>
								<Icon name={task.icon} />
							</span>
							<span className="con-day-task-text">
								<span className="con-day-task-title">{task.title}</span>
								<span className="con-day-task-sub">{task.sub}</span>
							</span>
							{task.count !== undefined && (
								<Tag
									value={String(task.count)}
									tone="count"
								/>
							)}
							<Icon name="chevron-right" />
						</Interactive>
					</li>
				))}
			</ul>
		)}
	</Card>
);

// The names of who stands in a block, the viewer first as "Jij": "Jij, Daan en Fleur".
const formatStaffNames = (convention: LoadedConvention, block: ConventionBlock | undefined): string | undefined => {
	const people = (block?.staffIds ?? [])
		.map((staffId) => convention.staff.find((person) => person.id === staffId))
		.filter((person) => person !== undefined);
	const sorted = people.toSorted((first, second) => Number(second.isMe) - Number(first.isMe));
	const names = sorted.map((person) => (person.isMe ? 'Jij' : person.name));

	return names.length > 0 ? LIST_FORMAT.format(names) : undefined;
};

// The steps of the day for "De dag": setting up (only on the day of the con's setup time), opening and closing with
// breaking down. A step that is over is done, the one going on is "Nu", one to come names who does it: whoever stands
// in the first block sets up, whoever stands in the last breaks down.
const buildDayPlan = (convention: LoadedConvention, today: ConventionDay, now: Date): TimelineStep[] => {
	const steps: TimelineStep[] = [];
	const opensAt = today.blocks[0]?.startsAt;
	const closesAt = today.blocks.at(-1)?.endsAt;
	const setupAt = convention.settings.setup_at ? new Date(convention.settings.setup_at) : undefined;

	if (!opensAt || !closesAt) {
		return steps;
	}

	if (setupAt && getDutchDay(setupAt) === today.day) {
		const step: TimelineStep = {
			title: `${SHORT_TIME_FORMAT.format(setupAt)} · Opbouw`,
			sub: formatStaffNames(convention, today.blocks[0]),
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

		steps.push(step);
	}

	const open: TimelineStep = {
		title: `${today.opensAt} · Open`,
		state: 'next',
		icon: 'clock',
	};

	if (now >= closesAt) {
		open.sub = 'Klaar';
		open.state = 'done';
		open.icon = 'success';
	} else if (now >= opensAt) {
		open.sub = 'Nu';
		open.state = 'waiting';
	}

	steps.push(open);

	const close: TimelineStep = {
		title: `${today.closesAt} · Dicht en afbouw`,
		sub: formatStaffNames(convention, today.blocks.at(-1)),
		state: 'next',
		icon: 'archive',
	};

	if (now >= closesAt) {
		close.sub = 'Nu';
		close.state = 'waiting';
		close.icon = 'clock';
	}

	steps.push(close);

	return steps;
};

type ConDayProps = {
	// The con of today, which the viewer is on the staff of.
	convention: LoadedConvention;
	// Today among the con's days.
	today: ConventionDay;
	// Today's scans, for the numbers of the event team and "Jij vandaag".
	scans: TodayScans;
	// Whether the viewer plans events (edit access to "Evenementen"): then the numbers and what to arrange, instead of
	// their own shift.
	isEventTeam: boolean;
	// Whether the screen is a phone: what to arrange comes first, and the roster shows only the blocks of now.
	isPhone: boolean;
};

// The staff see their shift with the scanner and today's roster, and once their day is done what goes home and what
// they did. The event team sees the numbers we can count (cards scanned, first times, who stands there by the roster),
// the roster, what to arrange today and the plan of the day.
const ConDay = ({
	convention,
	today,
	scans,
	isEventTeam,
	isPhone,
}: ConDayProps) => {
	const eventId = convention.loaded.event.id;
	const now = new Date();
	const isDone = !isEventTeam && isOwnDayDone(convention, today, now);
	const shift = findNextOwnShift(convention, now);
	const ownItems = convention.packing.filter((item) => item.staff_id === convention.ownStaffId);
	const ownMinutes = convention.ownStaffId === undefined ? 0 : buildStaffDay(convention, convention.ownStaffId, today).minutes;
	const isShortRoster = isEventTeam && isPhone;
	const rosterBlocks = isShortRoster ? today.blocks.filter((block) => !block.isOver).slice(0, PHONE_BLOCKS) : today.blocks;
	const todayRoster = buildRosterDays({
		...convention,
		days: [{
			...today,
			blocks: rosterBlocks,
		}],
	}, undefined, new Set());
	let rosterTitle = 'Vandaag op de stand';

	if (isShortRoster) {
		rosterTitle = 'Nu op de stand';
	} else if (isEventTeam) {
		rosterTitle = `Vandaag op de stand · ${formatWeekday(today).toLowerCase()}`;
	}

	return (
		<Columns className="con-day">
			<Column
				span={12}
				className="con-day-hero-column"
			>
				<ConHero
					convention={convention}
					today={today}
					scans={scans}
					isEventTeam={isEventTeam}
					isPhone={isPhone}
					isDone={isDone}
					now={now}
				/>
			</Column>

			{isDone && ownItems.length > 0 && (
				<Column
					span={{
						default: 12,
						desktop: 7,
					}}
				>
					<TakeHomeCard items={ownItems} />
				</Column>
			)}

			{isDone && (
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
			)}

			{!isDone && !isEventTeam && shift && shift.day.id === today.id && (
				<Column
					span={{
						default: 12,
						desktop: 7,
					}}
				>
					<OwnShiftCard
						convention={convention}
						shift={shift}
						now={now}
					/>
				</Column>
			)}

			{!isDone && rosterBlocks.length > 0 && (
				<Column span={12}>
					<Card
						header={(
							<div className="con-day-card-head">
								<h2 className="title is-h4">{rosterTitle}</h2>
								<Link
									value="Rooster"
									url={buildRosterUrl(eventId)}
									icon="arrow-right"
								/>
							</div>
						)}
					>
						{/* The page already says which day it is, so the day has no heading of its own. */}
						<Roster
							items={todayRoster.map((day) => ({
								...day,
								title: '',
							}))}
							blockLayout="row"
						/>
					</Card>
				</Column>
			)}

			{isEventTeam && (
				<Column
					span={{
						default: 12,
						desktop: 7,
					}}
					className="con-day-first-on-phone"
				>
					<TasksCard items={buildTasks(convention, today, isPhone)} />
				</Column>
			)}

			{isEventTeam && (
				<Column
					span={{
						default: 12,
						desktop: 5,
					}}
				>
					<Card
						header={(
							<div className="con-day-card-head">
								<h2 className="title is-h4">De dag</h2>
								<Link
									value="Meenemen"
									url={buildPackingUrl(eventId)}
									icon="arrow-right"
								/>
							</div>
						)}
					>
						<Timeline items={buildDayPlan(convention, today, now)} />
					</Card>
				</Column>
			)}
		</Columns>
	);
};

export default ConDay;
