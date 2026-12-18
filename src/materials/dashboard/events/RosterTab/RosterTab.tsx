// RosterTab is the "Rooster" tab of a con: one day at a time as a calendar. The event team sees the phase in a strip
// above it, with the step it asks (fix the roster, open it again, or send the one it deals out), and in a panel beside
// the day, on a phone a sheet, puts people in a block, decides a request "Ik kan toch niet", or sees who has not chosen
// yet. Someone on the staff sees the day with the programme and their own blocks dark, and goes from here to "Mijn
// blokken" and "Meenemen"; while the event team deals out the roster there is no day to see yet.

import { useState } from 'react';

import { useAskStaff } from '@/data/events/conDay';
import type { ConEditionBlock, ConEditionDay, ConEditionStaff, ConEditionWithdrawal, LoadedConEdition, RosterPhase } from '@/data/events/conEdition';
import { useAssignToBlock, useDecideWithdrawal, useFixRoster, useRemindStaff, useRemoveFromBlock, useReopenRoster, useSendRoster } from '@/data/events/roster';
import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { buildMyBlocksUrl, buildPackingUrl } from '@/lib/events/buildEventUrls';
import { buildRosterCalendar } from '@/lib/events/buildRosterCalendar';
import type { RosterCalendarOptions } from '@/lib/events/buildRosterCalendar';
import { buildRosterNotice } from '@/lib/events/buildRosterNotice';
import { findConDayOn } from '@/lib/events/calculateConDay';
import { canStandInBlock, countShortBy, findWaitingStaff, getStaffFace, isRosterHidden } from '@/lib/events/calculateRoster';
import { formatSignupDeadline } from '@/lib/events/formatSignupDeadline';
import { formatDate, formatTimeSpan, formatWeekday, formatWhen, parseDutchDateTime } from '@/lib/formatDates';
import { formatList } from '@/lib/formatList';
import { getFirstName } from '@/lib/members/getFirstName';
import Alert from '@/materials/basics/Alert/Alert';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import Modal from '@/materials/components/Modal/Modal';
import DayCalendar from '@/materials/dashboard/DayCalendar/DayCalendar';
import BlockPanel from '@/materials/dashboard/events/BlockPanel/BlockPanel';
import type { BlockPanelWay } from '@/materials/dashboard/events/BlockPanel/BlockPanel';
import RosterNotice from '@/materials/dashboard/events/RosterNotice/RosterNotice';
import RosterPanel from '@/materials/dashboard/events/RosterPanel/RosterPanel';
import Quote from '@/materials/dashboard/Quote/Quote';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import Field from '@/materials/forms/Field/Field';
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

// What the panel beside the roster shows: a request, or a block to put people in.
type RosterSelection = { kind: 'request'; id: number } | { kind: 'block'; id: number };

const HOURS_FORMAT = new Intl.NumberFormat('nl-NL');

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
		return 'Zeg je ja, dan heeft het blok nog genoeg mensen.';
	}

	const left = leftAlone ? `staat ${leftAlone} er alleen: ${worstShort} tekort` : `is het ${worstShort} tekort`;

	return `Zeg je ja, dan ${left}. De staff ziet het gat in de app en kan het vullen.`;
};

type RequestPanelProps = {
	// The con, for its staff, its blocks and the minimum per block.
	edition: LoadedConEdition;
	// The request "Ik kan toch niet" to decide.
	request: ConEditionWithdrawal;
	// Whether the decision is being saved.
	isPending: boolean;
	// Called with true to take the person out of the roster, with false to leave them in, and the line for them.
	onDecide: (isRemoved: boolean, answer: string) => void;
	// Called when the sheet closes on a phone.
	onClose: () => void;
};

// The panel for a request: who asks, for which blocks, why, the gap it would leave, and a line for who asked.
const RequestPanel = ({
	edition,
	request,
	isPending,
	onDecide,
	onClose,
}: RequestPanelProps) => {
	const [answer, setAnswer] = useState('');
	const { days, staff } = edition;
	const blocks = days.flatMap((day) => day.blocks);
	const person = staff.find((item) => item.id === request.staff_id);
	const firstName = getFirstName(person?.name ?? 'Iemand');
	const startsAt = new Date(request.starts_at);
	const endsAt = new Date(request.ends_at);
	const requestBlocks = blocks.filter((block) => block.staffIds.includes(request.staff_id) && block.startsAt >= startsAt && block.endsAt <= endsAt);
	const day = requestBlocks[0] ? findBlockDay(days, requestBlocks[0]) : undefined;
	const span = `${day ? formatWeekday(day) : ''} ${formatTimeSpan(startsAt, endsAt)}`;

	return (
		<RosterPanel
			title={`${person?.name ?? 'Iemand'} kan toch niet`}
			text={`${span} · ${formatWhen(request.created_at, 'dayTime').toLowerCase()}`}
			tag={{
				value: 'Vraag',
				tone: 'yellow',
			}}
			confirmLabel="Uit het rooster"
			isConfirmPending={isPending}
			onConfirm={() => onDecide(true, answer)}
			action={{
				value: 'Laten staan',
				variant: 'outline',
				disabled: isPending,
				onClick: () => onDecide(false, answer),
			}}
			onClose={onClose}
		>
			{request.reason && <Quote text={request.reason} />}
			<Alert
				variant="warning"
				value={buildWithdrawalWarning(edition, request, requestBlocks)}
			/>
			<Field
				label={`Bericht aan ${firstName}`}
				description="Niet verplicht. Het staat in de melding."
			>
				<TextInput
					maxLength={300}
					placeholder="Bijvoorbeeld: kun je tot 15:00 blijven?"
					value={answer}
					onChange={(change) => setAnswer(change.target.value)}
				/>
			</Field>
		</RosterPanel>
	);
};

// Who a reminder goes to: whoever still has to do something and has an account, but not the viewer themselves.
const findReminded = (waiting: ConEditionStaff[]): ConEditionStaff[] => waiting.filter((person) => person.memberId !== undefined && !person.isMe);

// What someone who has not chosen or passed on yet did say, per day: "Kan zondag niet · zaterdag nog niets".
const describeWaiting = (edition: LoadedConEdition, person: ConEditionStaff): string => {
	if (person.memberId === undefined) {
		return 'Geen account: jij zet diegene erin';
	}

	const refused = edition.days.filter((day) => edition.canCome.get(`${person.id}:${day.id}`) === false);

	if (edition.phase === 'passing') {
		return 'Gaf nog niets door';
	}

	if (refused.length === 0) {
		return 'Nog niets gekozen';
	}

	return `Kan ${formatList(refused.map((day) => formatWeekday(day).toLowerCase()))} niet, verder nog niets gekozen`;
};

type WaitingPanelProps = {
	// The con, for its phase and what everyone said.
	edition: LoadedConEdition;
	// Who still has to choose or to pass on when they can, and who has no account and stands nowhere yet.
	items: ConEditionStaff[];
	// Whether the reminder is being sent.
	isPending: boolean;
	// Called by "Inplannen" beside someone without an account.
	onPlan: (person: ConEditionStaff) => void;
	// Called by "Herinnering sturen" with who it goes to.
	onRemind: (people: ConEditionStaff[]) => void;
};

// The panel while the staff still chooses, or passes on when they can: who has not, and a reminder for them once the con
// is published.
const WaitingPanel = ({
	edition,
	items,
	isPending,
	onPlan,
	onRemind,
}: WaitingPanelProps) => {
	const reminded = edition.loaded.event.status === 'published' ? findReminded(items) : [];

	return (
		<Card variant="filled">
			<div className="roster-tab-waiting-head">
				<Title
					value={edition.phase === 'passing' ? 'Nog niet doorgegeven' : 'Nog niet gekozen'}
					size={4}
					element="h2"
				/>
				<p className="body is-small roster-tab-hint">{`${items.length} van ${edition.staff.length} in de staff`}</p>
			</div>
			<ul className="roster-tab-waiting-list">
				{items.map((person) => {
					const face = getStaffFace(person);

					return (
						<li
							key={person.id}
							className="roster-tab-waiting-person"
						>
							<Avatar
								src={face.src}
								name={face.name}
								size={32}
							/>
							<span className="roster-tab-waiting-text">
								<span className="body is-small roster-tab-waiting-name">{person.name}</span>
								<span className="body is-caption roster-tab-hint">{describeWaiting(edition, person)}</span>
							</span>
							{person.memberId === undefined && (
								<Button
									variant="outline"
									value="Inplannen"
									ariaLabel={`${person.name} inplannen`}
									onClick={() => onPlan(person)}
								/>
							)}
						</li>
					);
				})}
			</ul>
			{reminded.length > 0 && (
				<>
					<p className="body is-caption roster-tab-hint">{`Een herinnering gaat alleen naar ${formatList(reminded.map((person) => getFirstName(person.name)))}.`}</p>
					<Button
						variant="outline"
						value="Herinnering sturen"
						isWide
						isPending={isPending}
						onClick={() => onRemind(reminded)}
					/>
				</>
			)}
		</Card>
	);
};

// What the strip above the roster says about a phase: its tag, and what it means.
const describePhase = ({ settings, phase }: LoadedConEdition): { tag: TagProps; text: string } => {
	const closesAt = settings.signup_closes_at;

	switch (phase) {
		case 'open':
			return {
				tag: {
					value: 'Open',
					tone: 'purple',
				},
				text: `Inschrijven kan ${formatSignupDeadline(settings)}. De staff kiest zelf; jij ziet het hier binnenkomen.`,
			};
		case 'passing':
			return {
				tag: {
					value: 'Indelen',
					tone: 'purple',
				},
				text: `De staff geeft ${formatSignupDeadline(settings)} door wanneer ze kunnen. Jij kunt ze al in blokken zetten; niemand ziet iets tot je verstuurt.`,
			};
		case 'dealing':
			return {
				tag: {
					value: 'Indelen',
					tone: 'purple',
				},
				text: 'De staff gaf door wanneer ze kunnen. Jij zet ze in blokken; niemand ziet iets tot je verstuurt.',
			};
		case 'fixed':
			return settings.team_fills_roster
				? {
					tag: {
						value: 'Verstuurd',
						tone: 'good',
					},
					text: 'Iedereen kreeg zijn blokken. Wie toch niet kan, vraagt het jou.',
				}
				: {
					tag: { value: 'Vast' },
					text: `${closesAt ? `Sinds ${formatFixedSince(closesAt)}. ` : ''}De staff vult alleen nog een gat; eruit gaat via jou.`,
				};
		case 'on_the_day':
			return {
				tag: {
					value: 'Con-dag',
					tone: 'purple',
				},
				text: 'Wat begonnen of geweest is, ligt vast. Wat komt, pas jij nog aan.',
			};
	}
};

type RosterPhaseStripProps = {
	// The con, for its phase, its deadline and its block rules.
	edition: LoadedConEdition;
	// The step the phase asks of the event team, as a button at the end ("Versturen naar de staff"). Defaults to none.
	action?: ButtonProps;
};

// The strip above the roster for the event team: the phase as a tag with what it means, the block rules, and the one
// step it asks.
const RosterPhaseStrip = ({
	edition,
	action,
}: RosterPhaseStripProps) => {
	const { settings } = edition;
	const { tag, text } = describePhase(edition);

	return (
		<div className="roster-tab-phase">
			<Tag
				{...tag}
				isPill
			/>
			<p className="body is-small roster-tab-phase-text">{text}</p>
			<span className="body is-caption roster-tab-phase-rules">{`Blokken van ${HOURS_FORMAT.format(settings.block_minutes / 60)} uur · min. ${settings.min_per_block}, max. ${settings.max_per_block}`}</span>
			{action && <Button {...action} />}
		</div>
	);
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

type SendRosterDialogProps = {
	// The con, for who hears it and which blocks are short.
	edition: LoadedConEdition;
	// Whether the roster is being sent.
	isPending: boolean;
	// Called by "Versturen".
	onConfirm: () => void;
	// Called by "Nog niet" and when it closes.
	onClose: () => void;
};

// "Rooster versturen?": who hears their blocks, whom the event team has to tell itself, who said after being put in a
// block that they cannot, and what is still short.
const SendRosterDialog = ({
	edition,
	isPending,
	onConfirm,
	onClose,
}: SendRosterDialogProps) => {
	const { loaded, staff, days, settings } = edition;
	const told = staff.filter((person) => person.memberId !== undefined);
	const toTell = staff.filter((person) => person.memberId === undefined).map((person) => getFirstName(person.name));
	const gaps = days.flatMap((day) => day.blocks.filter((block) => countShortBy(block, settings) > 0).map((block) => (
		`${formatWeekday(day).toLowerCase()} ${formatTimeSpan(block.startsAt, block.endsAt)} (${block.staffIds.length} van min. ${settings.min_per_block})`
	)));

	const refused = days.flatMap((day) => day.blocks.flatMap((block) => {
		const unable = staff.filter((person) => block.staffIds.includes(person.id) && !canStandInBlock(edition, person.id, day, block));

		return unable.map((person) => `${getFirstName(person.name)} (${formatWeekday(day).toLowerCase()} ${formatTimeSpan(block.startsAt, block.endsAt)})`);
	}));

	return (
		<Modal
			open
			title="Rooster versturen?"
			text={loaded.event.name}
			confirmLabel="Versturen"
			cancelLabel="Nog niet"
			isConfirmPending={isPending}
			onConfirm={onConfirm}
			onClose={onClose}
		>
			<p className="body is-small">
				{`${told.length === 1 ? '1 persoon krijgt' : `${told.length} mensen krijgen`} een melding met hun blokken. Daarna staat het rooster vast; wie toch niet kan, vraagt het jou.`}
				{toTell.length > 0 && ` ${formatList(toTell)} ${toTell.length === 1 ? 'heeft' : 'hebben'} geen account: laat het zelf weten.`}
			</p>
			{refused.length > 0 && (
				<Alert
					variant="warning"
					value={`Ingedeeld op een tijd die niet kan: ${formatList(refused)}.`}
				/>
			)}
			{gaps.length > 0 && (
				<Alert
					variant="warning"
					value={`Nog niet vol: ${formatList(gaps)}. Versturen kan; een gat blijft open voor de staff.`}
				/>
			)}
		</Modal>
	);
};

type ReopenRosterDialogProps = {
	// Whether the dialog is open.
	open: boolean;
	// Whether the event team fills the roster: then the blocks are hidden again until it is sent once more.
	isTeamFillingRoster: boolean;
	// Whether the roster is being opened: the button shows a spinner then.
	isPending: boolean;
	// Called when the dialog closes without opening the roster.
	onClose: () => void;
	// Called by "Openzetten" with the moment until which staff choose again; the tab saves.
	onConfirm: (until: Date) => void;
};

// "Weer openzetten": until when the staff choose and change their own blocks, or pass on when they can, again. The
// moment must lie ahead.
const ReopenRosterDialog = ({
	open,
	isTeamFillingRoster,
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
			text={isTeamFillingRoster
				? 'De staff geeft weer door wanneer ze kunnen, tot het moment dat je kiest. De blokken ziet weer alleen het event-team, tot je opnieuw verstuurt.'
				: 'De staff kiest en wijzigt de blokken weer zelf, tot het moment dat je kiest. Daarna staat het rooster weer vast.'}
			confirmLabel="Openzetten"
			isConfirmDisabled={!until || parseDutchDateTime(until) <= new Date()}
			isConfirmPending={isPending}
			onConfirm={() => onConfirm(parseDutchDateTime(until))}
		>
			<Field label={isTeamFillingRoster ? 'Doorgeven kan tot' : 'Inschrijven kan tot'}>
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

// The step the phase asks of the event team, as the strip's button.
type PhaseSteps = {
	onFix: () => void;
	onReopen: () => void;
	onSend: () => void;
	isFixing: boolean;
};

const buildPhaseAction = (phase: RosterPhase, isPublished: boolean, { onFix, onReopen, onSend, isFixing }: PhaseSteps): ButtonProps | undefined => {
	switch (phase) {
		case 'open':
			return {
				value: 'Nu vastzetten',
				variant: 'outline',
				isPending: isFixing,
				onClick: onFix,
			};
		case 'fixed':
			return {
				value: 'Weer openzetten',
				variant: 'outline',
				onClick: onReopen,
			};
		case 'passing':
		case 'dealing':
			// The staff hears nothing about a con that is not published yet.
			return {
				value: 'Versturen naar de staff',
				disabled: !isPublished,
				onClick: onSend,
			};
		default:
			return undefined;
	}
};

type TeamRosterProps = {
	// The con with its roster and the open requests.
	edition: LoadedConEdition;
};

// The roster as the event team runs it: the phase strip with its step, the day, and beside it the panel for what is
// pressed: a block to put people in, or a request. From a tablet up it opens on the first request, and while the staff
// still chooses on who has not.
const TeamRoster = ({ edition }: TeamRosterProps) => {
	const { loaded, settings, days, staff, withdrawals, phase } = edition;
	const eventId = loaded.event.id;
	const isPublished = loaded.event.status === 'published';
	const isPhone = useMediaQuery(PHONE_QUERY);
	const decideWithdrawal = useDecideWithdrawal();
	const assignToBlock = useAssignToBlock();
	const askStaff = useAskStaff();
	const removeFromBlock = useRemoveFromBlock();
	const fixRoster = useFixRoster();
	const reopenRoster = useReopenRoster();
	const sendRoster = useSendRoster();
	const remindStaff = useRemindStaff();
	// What was pressed. Undefined until then: a sheet that comes up by itself on a phone would hide the day.
	const [selection, setSelection] = useState<RosterSelection>();
	// The day of the request the panel opens on, else the day the roster opens on.
	const [dayIndex, setDayIndex] = useState(() => {
		const firstRequest = withdrawals[0];
		const requestDayIndex = firstRequest ? days.findIndex((day) => day.blocks.some((block) => block.startsAt >= new Date(firstRequest.starts_at) && block.startsAt < new Date(firstRequest.ends_at))) : -1;

		return requestDayIndex >= 0 ? requestDayIndex : findStartDayIndex(days);
	});
	const [chosenIds, setChosenIds] = useState<string[]>([]);
	// On a con day the panel of a block first asks who can, and puts someone in itself when the event team wants to.
	const canAsk = phase === 'on_the_day';
	const [way, setWay] = useState<BlockPanelWay>(canAsk ? 'ask' : 'plan');
	const [newEntries, setNewEntries] = useState<Set<string>>(new Set());
	const [isReopenOpen, setIsReopenOpen] = useState(false);
	const [isSendOpen, setIsSendOpen] = useState(false);
	const firstRequest = isPhone ? undefined : withdrawals[0];
	const request = selection?.kind === 'request' ? withdrawals.find((item) => item.id === selection.id) : undefined;
	const shownRequest = selection ? request : firstRequest;
	const blockDay = selection?.kind === 'block' ? days.find((day) => day.blocks.some((block) => block.id === selection.id)) : undefined;
	const block = blockDay?.blocks.find((item) => selection?.kind === 'block' && item.id === selection.id);
	const waiting = phase === 'open' || phase === 'passing' ? findWaitingStaff(edition) : [];
	const isWaitingShown = waiting.length > 0 && !shownRequest && !block;
	const hasPanel = shownRequest !== undefined || block !== undefined || isWaitingShown;

	const handleOpenBlock = (opened: ConEditionBlock, chosen: string[] = []) => {
		setSelection({
			kind: 'block',
			id: opened.id,
		});
		setChosenIds(chosen);
	};

	// Someone without an account goes in a block with room: the first one that is short, else the first with a place left.
	const handlePlan = (person: ConEditionStaff) => {
		const coming = days.flatMap((day) => day.blocks.filter((item) => !item.hasStarted && item.staffIds.length < settings.max_per_block && !item.staffIds.includes(person.id)));
		const target = coming.find((item) => countShortBy(item, settings) > 0) ?? coming[0];

		if (target) {
			setDayIndex(days.findIndex((day) => day.id === target.dayId));
			handleOpenBlock(target, [String(person.id)]);
		}
	};

	const handleDecide = (isRemoved: boolean, answer: string) => {
		if (!shownRequest) {
			return;
		}

		decideWithdrawal.mutate({
			request: shownRequest,
			isRemoved,
			answer: answer.trim() || undefined,
			name: staff.find((item) => item.id === shownRequest.staff_id)?.name,
		}, { onSuccess: () => setSelection(undefined) });
	};

	const handleAssign = (people: ConEditionStaff[]) => {
		if (!block) {
			return;
		}

		assignToBlock.mutate({
			block,
			people,
			day: blockDay,
			isHidden: isRosterHidden(settings),
		}, {
			onSuccess: () => {
				setNewEntries((current) => new Set([...current, ...people.map((person) => `${block.id}:${person.id}`)]));
				setSelection(undefined);
				setChosenIds([]);
			},
		});
	};

	const handleAsk = (people: ConEditionStaff[]) => {
		if (!block) {
			return;
		}

		askStaff.mutate({
			block,
			people,
		}, {
			onSuccess: () => {
				setSelection(undefined);
				setChosenIds([]);
			},
		});
	};

	const handleClose = () => setSelection(undefined);

	return (
		<>
			<RosterPhaseStrip
				edition={edition}
				action={buildPhaseAction(phase, isPublished, {
					onFix: () => fixRoster.mutate(eventId),
					onReopen: () => setIsReopenOpen(true),
					onSend: () => setIsSendOpen(true),
					isFixing: fixRoster.isPending,
				})}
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
									blockId: block?.id,
									requestId: shownRequest?.id,
								},
								newEntries,
								onOpenBlock: (opened) => handleOpenBlock(opened),
								onOpenRequest: (opened) => setSelection({
									kind: 'request',
									id: opened.id,
								}),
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
							{shownRequest && (
								<RequestPanel
									key={shownRequest.id}
									edition={edition}
									request={shownRequest}
									isPending={decideWithdrawal.isPending}
									onDecide={handleDecide}
									onClose={handleClose}
								/>
							)}
							{block && blockDay && (
								<BlockPanel
									edition={edition}
									block={block}
									day={blockDay}
									way={way}
									chosenIds={chosenIds}
									isPending={assignToBlock.isPending || askStaff.isPending}
									onChosenIdsChange={setChosenIds}
									onConfirm={way === 'ask' ? handleAsk : handleAssign}
									onWayChange={canAsk
										? (nextWay) => {
											setWay(nextWay);
											setChosenIds([]);
										}
										: undefined}
									onRemove={isRosterHidden(settings)
										? (person) => removeFromBlock.mutate({
											block,
											person,
										})
										: undefined}
									onClose={handleClose}
								/>
							)}
							{isWaitingShown && (
								<WaitingPanel
									edition={edition}
									items={waiting}
									isPending={remindStaff.isPending}
									onPlan={handlePlan}
									onRemind={(people) => remindStaff.mutate({
										eventId,
										people,
									})}
								/>
							)}
						</Column>
					)}
				</Columns>
			)}

			{isSendOpen && (
				<SendRosterDialog
					edition={edition}
					isPending={sendRoster.isPending}
					onConfirm={() => sendRoster.mutate(eventId, { onSuccess: () => setIsSendOpen(false) })}
					onClose={() => setIsSendOpen(false)}
				/>
			)}
			<ReopenRosterDialog
				open={isReopenOpen}
				isTeamFillingRoster={settings.team_fills_roster}
				isPending={reopenRoster.isPending}
				onClose={() => setIsReopenOpen(false)}
				onConfirm={(until) => reopenRoster.mutate({
					eventId,
					until,
				}, { onSuccess: () => setIsReopenOpen(false) })}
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

// The roster as someone on the staff reads it: the notice about it, the day with the programme and their own blocks
// dark, once there is a roster to read, and the ways on to "Mijn blokken" and "Meenemen".
const StaffRoster = ({
	edition,
	contactName,
}: StaffRosterProps) => {
	const { loaded, settings, days } = edition;
	const contact = contactName ? getFirstName(contactName) : 'het event-team';
	const [dayIndex, setDayIndex] = useState(() => findStartDayIndex(days));

	return (
		<>
			<RosterNotice {...buildRosterNotice(edition, contact)} />

			{days.length === 0 && <NoDaysNote />}

			{days.length > 0 && !isRosterHidden(settings) && (
				<RosterDays
					edition={edition}
					dayIndex={dayIndex}
					onDayIndexChange={setDayIndex}
					options={{
						now: new Date(),
						hasProgramme: true,
						contactName: contact,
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
