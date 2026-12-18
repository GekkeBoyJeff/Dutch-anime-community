// RosterTab is the "Rooster" tab of a con: one day at a time as a calendar. The event team sees the phase in a strip
// above it, can open signing up again, and in a panel beside the day decides a request "Ik kan toch niet" or fills an
// open place ("Inplannen"). Someone on the staff sees the day with the programme and their own blocks dark, and goes
// from here to "Mijn blokken" and "Meenemen".

import { useState } from 'react';

import type { ConEditionBlock, ConEditionDay, ConEditionSettings, ConEditionWithdrawal, LoadedConEdition, RosterPhase } from '@/data/events/conEdition';
import { useAssignToBlock, useDecideWithdrawal, useReopenRoster } from '@/data/events/roster';
import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { buildMyBlocksUrl, buildPackingUrl } from '@/lib/events/buildEventUrls';
import { buildRosterCalendar } from '@/lib/events/buildRosterCalendar';
import type { RosterCalendarOptions } from '@/lib/events/buildRosterCalendar';
import { findConDayOn } from '@/lib/events/calculateConDay';
import { buildStaffDay, countShortBy } from '@/lib/events/calculateRoster';
import { formatDate, formatDayTitle, formatTimeSpan, formatWeekday, parseDutchDateTime } from '@/lib/formatDates';
import Alert from '@/materials/basics/Alert/Alert';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import Modal from '@/materials/components/Modal/Modal';
import DayCalendar from '@/materials/dashboard/DayCalendar/DayCalendar';
import RosterNotice from '@/materials/dashboard/events/RosterNotice/RosterNotice';
import type { RosterNoticeProps } from '@/materials/dashboard/events/RosterNotice/RosterNotice';
import PersonChip from '@/materials/dashboard/PersonChip/PersonChip';
import Quote from '@/materials/dashboard/Quote/Quote';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import Field from '@/materials/forms/Field/Field';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import TextInput from '@/materials/forms/TextInput/TextInput';

export type RosterTabProps = {
	// The con with its roster.
	edition: LoadedConEdition;
	// Whether the viewer is on the event team: then the phase strip, filling gaps and deciding requests.
	canEdit: boolean;
	// The name of the con's contact person, whom staff asks to get out of the roster. Defaults to none: the notice then
	// names "het event-team".
	contactName?: string;
};

// What the panel beside the roster shows: a request, or a gap being filled.
type RosterSelection = { kind: 'request'; id: number } | { kind: 'gap'; blockId: number };

// The day after the closing date, from when the roster is fixed ("woensdag 19 nov").
const formatFixedSince = (closesAt: string): string => {
	const next = new Date(closesAt);

	next.setMinutes(next.getMinutes() + 1);
	return formatDate(next, 'weekdayShortDay');
};

// The day a block is on.
const findBlockDay = (days: ConEditionDay[], block: ConEditionBlock): ConEditionDay | undefined => days.find((day) => day.id === block.dayId);

// What taking someone out of their blocks leaves: enough people, or how many short, and who would stand alone.
const buildWithdrawalWarning = (edition: LoadedConEdition, request: ConEditionWithdrawal, requestBlocks: ConEditionBlock[]): string => {
	const { settings, staff } = edition;
	let worstShort = 0;
	let leftAlone: string | undefined;

	for (const block of requestBlocks) {
		const remaining = block.staffIds.filter((staffId) => staffId !== request.staff_id);
		const shortBy = settings.min_per_block - remaining.length;

		if (shortBy > worstShort) {
			worstShort = shortBy;
			leftAlone = remaining.length === 1 ? staff.find((item) => item.id === remaining[0])?.name : undefined;
		}
	}

	if (worstShort === 0) {
		return 'Haal je hem eruit, dan heeft het blok nog genoeg mensen.';
	}

	return leftAlone
		? `Haal je hem eruit, dan staat ${leftAlone} er alleen: ${worstShort} tekort. De staff ziet het gat in de app en kan het vullen.`
		: `Haal je hem eruit, dan is het ${worstShort} tekort. De staff ziet het gat in de app en kan het vullen.`;
};

type RequestPanelProps = {
	// The con, for its staff, its blocks and the minimum per block.
	edition: LoadedConEdition;
	// The request "Ik kan toch niet" to decide.
	request: ConEditionWithdrawal;
	// Called with true to take the person out of the roster, with false to leave them in.
	onDecide: (isRemoved: boolean) => void;
};

// The panel beside the roster for a request: who asks, for which block, why, and the gap it would leave.
const RequestPanel = ({
	edition,
	request,
	onDecide,
}: RequestPanelProps) => {
	const { days, staff } = edition;
	const blocks = days.flatMap((day) => day.blocks);
	const person = staff.find((item) => item.id === request.staff_id);
	const startsAt = new Date(request.starts_at);
	const endsAt = new Date(request.ends_at);
	const requestBlocks = blocks.filter((block) => block.staffIds.includes(request.staff_id) && block.startsAt >= startsAt && block.endsAt <= endsAt);
	const day = requestBlocks[0] ? findBlockDay(days, requestBlocks[0]) : undefined;
	const span = `${day ? formatWeekday(day) : ''} ${formatTimeSpan(startsAt, endsAt)}`;

	return (
		<>
			<div className="roster-tab-panel-head">
				<div>
					<Title
						text={`${person?.name ?? 'Iemand'} kan toch niet`}
						size={3}
						element="h2"
					/>
					<p className="body is-caption roster-tab-panel-sub">{`${span} · ${formatDate(request.created_at, 'shortDayTime')}`}</p>
				</div>
				<Tag
					value="Vraag"
					tone="yellow"
					isPill
				/>
			</div>
			<div className="roster-tab-panel-person">
				<Avatar
					src={person?.avatarUrl}
					size={32}
				/>
				<span className="roster-tab-panel-person-text">
					<span className="body is-small">{person?.name}</span>
					<span className="body is-caption roster-tab-panel-person-sub">{`Staat ${span.toLowerCase()} in het rooster`}</span>
				</span>
			</div>
			{request.reason && <Quote text={request.reason} />}
			<Alert
				variant="warning"
				value={buildWithdrawalWarning(edition, request, requestBlocks)}
			/>
			<div className="roster-tab-panel-actions">
				<Button
					variant="outline"
					value="Laten staan"
					onClick={() => onDecide(false)}
				/>
				<Button
					value="Uit het rooster"
					onClick={() => onDecide(true)}
				/>
			</div>
		</>
	);
};

// Who from the staff could fill a gap, with what they do that day: those standing right before or after it first ("een
// blok langer"), then those with other blocks that day, then those with none. Only who is not in the block yet and can
// come that day.
const findGapCandidates = (edition: LoadedConEdition, gapBlock: ConEditionBlock, day: ConEditionDay | undefined) => {
	const dayBlocks = day?.blocks ?? [];
	const candidates = edition.staff.filter((person) => !gapBlock.staffIds.includes(person.id) && edition.canCome.get(`${person.id}:${gapBlock.dayId}`) !== false);
	const unsortedCandidates = candidates.map((person) => {
		const own = dayBlocks.filter((block) => block.staffIds.includes(person.id));
		const isNext = own.some((block) => block.endsAt.getTime() === gapBlock.startsAt.getTime() || block.startsAt.getTime() === gapBlock.endsAt.getTime());
		let description = `Nog niets op ${day ? formatWeekday(day).toLowerCase() : 'die dag'}`;

		if (day && own.length > 0) {
			description = `Staat er ${buildStaffDay(edition, person.id, day).text}${isNext ? ' · een blok langer' : ''}`;
		}

		// Standing right before or after the gap first, then other blocks that day, then none.
		const nextOrder = isNext ? 0 : 1;
		const dayOrder = own.length > 0 ? 0 : 2;

		return {
			person,
			description,
			order: nextOrder + dayOrder,
		};
	});

	return unsortedCandidates.toSorted((first, second) => first.order - second.order);
};

type GapPanelProps = {
	// The con, for its staff, who can come which day, and the minimum per block.
	edition: LoadedConEdition;
	// The block that is short of people.
	gapBlock: ConEditionBlock;
	// The id of the staff member chosen to fill it, as text. Defaults to none chosen.
	chosenStaffId?: string;
	// Called when another staff member is chosen.
	onChosenStaffChange: (staffId: string) => void;
	// Called by "Inplannen".
	onAssign: () => void;
};

// The panel beside the roster for a gap: who stands there now, and who from the staff could, those who stand right
// before or after first ("een blok langer").
const GapPanel = ({
	edition,
	gapBlock,
	chosenStaffId,
	onChosenStaffChange,
	onAssign,
}: GapPanelProps) => {
	const { settings, staff } = edition;
	const day = findBlockDay(edition.days, gapBlock);
	const sortedCandidates = findGapCandidates(edition, gapBlock, day);

	return (
		<>
			<div className="roster-tab-panel-head">
				<div>
					<Title
						value={`${day ? formatWeekday(day) : ''} · ${formatTimeSpan(gapBlock.startsAt, gapBlock.endsAt)}`}
						size={3}
						element="h2"
					/>
					<p className="body is-caption roster-tab-panel-sub">{day ? formatDayTitle(day) : ''}</p>
				</div>
				<Tag
					value={`${countShortBy(gapBlock, settings)} tekort`}
					tone="red"
					isPill
				/>
			</div>
			<p className="body is-small">Er staan nu</p>
			<div className="roster-tab-panel-chips">
				{gapBlock.staffIds.length === 0 && <span className="body is-small">Nog niemand</span>}
				{gapBlock.staffIds.map((staffId) => {
					const person = staff.find((item) => item.id === staffId);

					return (
						<PersonChip
							key={staffId}
							name={person?.name ?? ''}
							avatarUrl={person?.avatarUrl}
						/>
					);
				})}
			</div>
			<p className="body is-small">Uit de staff</p>
			{sortedCandidates.length === 0 && <p className="body is-small">Iedereen uit de staff staat er al of kan die dag niet.</p>}
			{sortedCandidates.length > 0 && (
				<RadioGroup
					variant="card"
					ariaLabel="Uit de staff"
					value={chosenStaffId ?? ''}
					onValueChange={onChosenStaffChange}
					items={sortedCandidates.map((candidate) => ({
						value: String(candidate.person.id),
						label: candidate.person.name,
						description: candidate.description,
					}))}
				/>
			)}
			<p className="body is-caption">De staff ziet het gat ook in de app en kan zich zelf inschrijven.</p>
			<Button
				value="Inplannen"
				isWide
				disabled={!chosenStaffId}
				onClick={onAssign}
			/>
		</>
	);
};

type RosterPhaseStripProps = {
	// The con's roster settings: until when staff sign up, and the block length and limits.
	settings: ConEditionSettings;
	// Where the roster stands: open, fixed, or the con day itself.
	phase: RosterPhase;
	// Called by "Weer openzetten", which a fixed roster shows.
	onReopen: () => void;
};

// The strip above the roster for the event team: the phase as a tag with what it means, the block rules, and for a
// fixed roster "Weer openzetten".
const RosterPhaseStrip = ({
	settings,
	phase,
	onReopen,
}: RosterPhaseStripProps) => (
	<div className="roster-tab-phase">
		{phase === 'open' && (
			<>
				<Tag
					value="Open"
					tone="good"
					isPill
				/>
				<p className="body is-small roster-tab-phase-text">
					{settings.signup_closes_at
						? `Inschrijven kan tot ${formatDate(settings.signup_closes_at, 'weekdayDayTime')}. De staff kiest en wijzigt zelf.`
						: 'De staff kiest en wijzigt zelf, tot de con begint.'}
				</p>
			</>
		)}
		{phase === 'fixed' && (
			<>
				<Tag
					value="Vast"
					isPill
				/>
				<p className="body is-small roster-tab-phase-text">
					{`Sinds ${settings.signup_closes_at ? formatFixedSince(settings.signup_closes_at) : ''}. De staff vult alleen nog een gat; eruit gaat via jou.`}
				</p>
			</>
		)}
		{phase === 'on_the_day' && (
			<>
				<Tag
					value="Con-dag"
					tone="purple"
					isPill
				/>
				<p className="body is-small roster-tab-phase-text">Wat begonnen of geweest is, ligt vast. Wat komt, pas jij nog aan.</p>
			</>
		)}
		<span className="body is-caption roster-tab-phase-rules">{`Blokken van ${new Intl.NumberFormat('nl-NL').format(settings.block_minutes / 60)} uur · min. ${settings.min_per_block}, max. ${settings.max_per_block}`}</span>
		{phase === 'fixed' && (
			<Button
				variant="outline"
				value="Weer openzetten"
				onClick={onReopen}
			/>
		)}
	</div>
);

// The notice above the roster for the con's staff: until when they choose their own blocks, that it is the con day, or
// that the roster is fixed and whom to ask to get out.
const buildStaffNotice = (settings: ConEditionSettings, phase: RosterPhase, contactName: string | undefined): RosterNoticeProps => {
	const notice: RosterNoticeProps = {
		icon: phase === 'open' ? 'clock' : 'lock',
		title: 'Het rooster staat vast',
		text: `Een gat vullen kan nog. Eruit? Dat vraag je ${contactName ?? 'het event-team'}.`,
		isOpen: phase === 'open',
	};

	if (phase === 'open' && settings.signup_closes_at) {
		notice.title = `Inschrijven kan tot ${formatDate(settings.signup_closes_at, 'weekdayDayTime')}`;
		notice.text = 'Kies blokken van 2 uur. Tot dan wijzig je ze zelf; daarna staat het rooster vast.';
	} else if (phase === 'on_the_day') {
		notice.title = 'Het is con-dag';
		notice.text = 'Wat begonnen of geweest is, ligt vast.';
	}

	return notice;
};

type StaffRosterActionsProps = {
	// The con.
	eventId: number;
};

// The ways on for someone on the staff, under the roster: "Mijn blokken" and "Meenemen".
const StaffRosterActions = ({ eventId }: StaffRosterActionsProps) => (
	<div className="roster-tab-actions">
		<Button
			variant="outline"
			value="Mijn blokken"
			url={buildMyBlocksUrl(eventId)}
		/>
		<Button
			variant="outline"
			value="Meenemen"
			url={buildPackingUrl(eventId)}
		/>
	</div>
);

type ReopenRosterDialogProps = {
	// Whether the dialog is open.
	open: boolean;
	// Whether the roster is being opened: the button shows a spinner then.
	isPending: boolean;
	// Called when the dialog closes without opening the roster.
	onClose: () => void;
	// Called by "Openzetten" with the moment until which staff choose again; the tab saves.
	onConfirm: (until: Date) => void;
};

// "Weer openzetten": until when the staff choose and change their own blocks again. The moment must lie ahead.
const ReopenRosterDialog = ({
	open,
	isPending,
	onClose,
	onConfirm,
}: ReopenRosterDialogProps) => {
	const [until, setUntil] = useState('');

	return (
		<Modal
			open={open}
			onClose={onClose}
			title="Weer openzetten"
			text="De staff kiest en wijzigt de blokken weer zelf, tot het moment dat je kiest. Daarna staat het rooster weer vast."
			confirmLabel="Openzetten"
			isConfirmDisabled={!until || parseDutchDateTime(until) <= new Date()}
			isConfirmPending={isPending}
			onConfirm={() => onConfirm(parseDutchDateTime(until))}
		>
			<Field label="Inschrijven kan tot">
				<TextInput
					type="datetime-local"
					value={until}
					onChange={(change) => setUntil(change.target.value)}
				/>
			</Field>
		</Modal>
	);
};

// The line under the roster's place while the con has no days yet.
const NoDaysNote = () => <p className="body is-small">Nog geen dagen. Zet de dagen en openingstijden bij Aanpassen; daarna komen de blokken.</p>;

// The day the roster opens on: the one that is on during the con, else its first day.
const findStartDayIndex = (days: ConEditionDay[]): number => Math.max(days.findIndex((day) => day === findConDayOn(days, new Date())), 0);

type RosterDaysProps = {
	// The con with its roster.
	edition: LoadedConEdition;
	// The day shown, as its place among the con's days.
	dayIndex: number;
	// Called with another day from the day switch.
	onDayIndexChange: (dayIndex: number) => void;
	// How the day is drawn. Its layout follows the width: per person on a tablet and a computer, per block on a phone.
	options: RosterCalendarOptions;
};

// The day switch, with how many open places each day has, and the day as a calendar.
const RosterDays = ({
	edition,
	dayIndex,
	onDayIndexChange,
	options,
}: RosterDaysProps) => {
	const isPhone = useMediaQuery(PHONE_QUERY);
	const day = edition.days[dayIndex];

	if (!day) {
		return null;
	}

	return (
		<div className="roster-tab-days">
			{edition.days.length > 1 && (
				<SegmentedControl
					items={edition.days.map((item, index) => {
						const openCount = item.blocks.filter((block) => countShortBy(block, edition.settings) > 0).length;

						return {
							value: String(index),
							label: formatWeekday(item),
							count: openCount > 0 ? openCount : undefined,
						};
					})}
					value={String(dayIndex)}
					ariaLabel="Dag"
					onValueChange={(index) => onDayIndexChange(Number(index))}
				/>
			)}
			<DayCalendar {...buildRosterCalendar(edition, day, isPhone ? 'blocks' : 'people', options)} />
		</div>
	);
};

type TeamRosterProps = {
	// The con with its roster and the open requests.
	edition: LoadedConEdition;
};

// The roster as the event team runs it: the phase strip, the day, and beside it the panel that decides a request or
// fills an open place, and "Weer openzetten". It opens on the first request.
const TeamRoster = ({ edition }: TeamRosterProps) => {
	const { loaded, settings, days, staff, withdrawals, phase } = edition;
	const decideWithdrawal = useDecideWithdrawal();
	const assignToBlock = useAssignToBlock();
	const reopenRoster = useReopenRoster();
	const [selection, setSelection] = useState<RosterSelection | undefined>(withdrawals[0]
		? {
			kind: 'request',
			id: withdrawals[0].id,
		}
		: undefined);
	// The day of the request the panel opens on, else the day the roster opens on.
	const [dayIndex, setDayIndex] = useState(() => {
		const firstRequest = withdrawals[0];
		const requestDayIndex = firstRequest ? days.findIndex((day) => day.blocks.some((block) => block.startsAt >= new Date(firstRequest.starts_at) && block.startsAt < new Date(firstRequest.ends_at))) : -1;

		return requestDayIndex >= 0 ? requestDayIndex : findStartDayIndex(days);
	});
	const [chosenStaff, setChosenStaff] = useState<string>();
	const [newEntries, setNewEntries] = useState<Set<string>>(new Set());
	const [isReopenOpen, setIsReopenOpen] = useState(false);
	const blocks = days.flatMap((day) => day.blocks);
	const request = selection?.kind === 'request' ? withdrawals.find((item) => item.id === selection.id) : undefined;
	const gapBlock = selection?.kind === 'gap' ? blocks.find((block) => block.id === selection.blockId) : undefined;
	const hasPanel = request !== undefined || gapBlock !== undefined;

	const handleOpenGap = (block: ConEditionBlock) => {
		setSelection({
			kind: 'gap',
			blockId: block.id,
		});
		setChosenStaff(undefined);
	};

	const handleOpenRequest = (opened: ConEditionWithdrawal) => setSelection({
		kind: 'request',
		id: opened.id,
	});

	const handleDecide = (isRemoved: boolean) => {
		if (!request) {
			return;
		}

		decideWithdrawal.mutate({
			request,
			isRemoved,
			name: staff.find((item) => item.id === request.staff_id)?.name,
		}, { onSuccess: () => setSelection(undefined) });
	};

	const handleAssign = () => {
		const person = staff.find((item) => String(item.id) === chosenStaff);

		if (!gapBlock || !person) {
			return;
		}

		assignToBlock.mutate({
			block: gapBlock,
			person,
			day: findBlockDay(days, gapBlock),
		}, {
			onSuccess: () => {
				setNewEntries((current) => new Set([...current, `${gapBlock.id}:${person.id}`]));
				setSelection(undefined);
				setChosenStaff(undefined);
			},
		});
	};

	const handleReopen = (until: Date) => reopenRoster.mutate({
		eventId: loaded.event.id,
		until,
	}, { onSuccess: () => setIsReopenOpen(false) });

	return (
		<>
			<RosterPhaseStrip
				settings={settings}
				phase={phase}
				onReopen={() => setIsReopenOpen(true)}
			/>

			{days.length === 0 && <NoDaysNote />}

			{days.length > 0 && (
				<Columns>
					<Column
						span={{
							default: 12,
							desktop: hasPanel ? 8 : 12,
						}}
					>
						<RosterDays
							edition={edition}
							dayIndex={dayIndex}
							onDayIndexChange={setDayIndex}
							options={{
								now: new Date(),
								hasProgramme: false,
								selected: {
									blockId: gapBlock?.id,
									requestId: request?.id,
								},
								newEntries,
								onOpenGap: handleOpenGap,
								onOpenRequest: handleOpenRequest,
							}}
						/>
					</Column>
					{hasPanel && (
						<Column
							span={{
								default: 12,
								desktop: 4,
							}}
							className="roster-tab-panel"
						>
							<Card variant="filled">
								{request && (
									<RequestPanel
										edition={edition}
										request={request}
										onDecide={handleDecide}
									/>
								)}
								{gapBlock && (
									<GapPanel
										edition={edition}
										gapBlock={gapBlock}
										chosenStaffId={chosenStaff}
										onChosenStaffChange={setChosenStaff}
										onAssign={handleAssign}
									/>
								)}
							</Card>
						</Column>
					)}
				</Columns>
			)}

			<ReopenRosterDialog
				open={isReopenOpen}
				isPending={reopenRoster.isPending}
				onClose={() => setIsReopenOpen(false)}
				onConfirm={handleReopen}
			/>
		</>
	);
};

type StaffRosterProps = {
	// The con with its roster.
	edition: LoadedConEdition;
	// The name of the con's contact person, whom staff asks to get out of the roster. Defaults to none: "het event-team".
	contactName?: string;
};

// The roster as someone on the staff reads it: the notice about the phase, the day with the programme and their own
// blocks dark, and the ways on to "Mijn blokken" and "Meenemen".
const StaffRoster = ({
	edition,
	contactName,
}: StaffRosterProps) => {
	const { loaded, settings, days, phase } = edition;
	const [dayIndex, setDayIndex] = useState(() => findStartDayIndex(days));

	return (
		<>
			<RosterNotice {...buildStaffNotice(settings, phase, contactName)} />

			{days.length === 0 && <NoDaysNote />}

			{days.length > 0 && (
				<RosterDays
					edition={edition}
					dayIndex={dayIndex}
					onDayIndexChange={setDayIndex}
					options={{
						now: new Date(),
						hasProgramme: true,
					}}
				/>
			)}

			{edition.ownStaffId !== undefined && <StaffRosterActions eventId={loaded.event.id} />}
		</>
	);
};

const RosterTab = ({
	edition,
	canEdit,
	contactName,
}: RosterTabProps) => (
	<div className="roster-tab">
		{canEdit && <TeamRoster edition={edition} />}
		{!canEdit && (
			<StaffRoster
				edition={edition}
				contactName={contactName}
			/>
		)}
	</div>
);

export default RosterTab;
