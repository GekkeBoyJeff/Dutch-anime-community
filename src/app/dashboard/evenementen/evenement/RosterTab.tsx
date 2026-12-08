'use client';

// 'use client' makes this component also run in the browser: it keeps the chosen request or gap in state and saves the
// roster there.

import { useState } from 'react';

import { classNames } from '@/lib/classNames';
import { formatDayTitle, buildMyBlocksUrl, buildPackingUrl, buildRosterDays, buildScannerUrl, countShortBy, buildStaffDay, formatTimeSpan, formatWeekday } from '@/lib/loadConvention';
import type { ConventionBlock, ConventionDay, ConventionWithdrawal, LoadedConvention } from '@/lib/loadConvention';
import { getSupabase } from '@/lib/supabase';
import Alert from '@/materials/basics/Alert/Alert';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import Modal from '@/materials/components/Modal/Modal';
import { notify } from '@/materials/components/Notification/Notification';
import PersonChip from '@/materials/dashboard/PersonChip/PersonChip';
import Quote from '@/materials/dashboard/Quote/Quote';
import Roster from '@/materials/dashboard/Roster/Roster';
import Field from '@/materials/forms/Field/Field';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import TextInput from '@/materials/forms/TextInput/TextInput';

// The "Rooster" tab of a con. The event team sees the phase in a strip above the roster, can open signing up again, and
// in a panel beside the roster decides a request "Ik kan toch niet" or fills a gap ("Inplannen"). Someone on the staff
// sees the same roster with their own blocks in gold, and goes from here to "Mijn blokken" and "Meenemen".

type RosterTabProps = {
	// The con with its roster.
	convention: LoadedConvention;
	// Whether the viewer is on the event team: then the phase strip, filling gaps and deciding requests.
	canEdit: boolean;
	// The name of the con's contact person, whom staff asks to get out of the roster. Defaults to none: the notice then
	// names "het event-team".
	contactName?: string;
	// Called after a change, to load the con again.
	onChange: () => void;
};

// What the panel beside the roster shows: a request, or a gap being filled.
type RosterSelection = { kind: 'request'; id: number } | { kind: 'gap'; blockId: number };

const LONG_DATE_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	weekday: 'long',
	day: 'numeric',
	month: 'long',
	timeZone: 'Europe/Amsterdam',
});

const MOMENT_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	weekday: 'long',
	day: 'numeric',
	month: 'long',
	hour: '2-digit',
	minute: '2-digit',
	timeZone: 'Europe/Amsterdam',
});

const ASKED_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'short',
	hour: '2-digit',
	minute: '2-digit',
	timeZone: 'Europe/Amsterdam',
});

// The day after the closing date, from when the roster is fixed ("woensdag 19 november").
const formatFixedSince = (closesAt: string): string => {
	const next = new Date(closesAt);

	next.setMinutes(next.getMinutes() + 1);
	return LONG_DATE_FORMAT.format(next);
};

// The day a block is on.
const findBlockDay = (days: ConventionDay[], block: ConventionBlock): ConventionDay | undefined => days.find((day) => day.id === block.dayId);

type RequestPanelProps = {
	// The con, for its staff, its blocks and the minimum per block.
	convention: LoadedConvention;
	// The request "Ik kan toch niet" to decide.
	request: ConventionWithdrawal;
	// Called with true to take the person out of the roster, with false to leave them in.
	onDecide: (remove: boolean) => void;
};

// The panel beside the roster for a request: who asks, for which block, why, and the gap it would leave.
const RequestPanel = ({
	convention,
	request,
	onDecide,
}: RequestPanelProps) => {
	const { settings, days, staff } = convention;
	const blocks = days.flatMap((day) => day.blocks);
	const person = staff.find((item) => item.id === request.staff_id);
	const startsAt = new Date(request.starts_at);
	const endsAt = new Date(request.ends_at);
	const requestBlocks = blocks.filter((block) => block.staffIds.includes(request.staff_id) && block.startsAt >= startsAt && block.endsAt <= endsAt);
	const day = requestBlocks[0] ? findBlockDay(days, requestBlocks[0]) : undefined;
	const span = `${day ? formatWeekday(day) : ''} ${formatTimeSpan(startsAt, endsAt)}`;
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

	let warning = 'Haal je hem eruit, dan heeft het blok nog genoeg mensen.';

	if (worstShort > 0) {
		warning = leftAlone
			? `Haal je hem eruit, dan staat ${leftAlone} er alleen: ${worstShort} tekort. De staff ziet het gat in de app en kan het vullen.`
			: `Haal je hem eruit, dan is het ${worstShort} tekort. De staff ziet het gat in de app en kan het vullen.`;
	}

	return (
		<>
			<div className="con-roster-panel-head">
				<div>
					<Title
						text={`${person?.name ?? 'Iemand'} kan toch niet`}
						size={3}
						element="h2"
					/>
					<p className="body is-caption con-roster-panel-sub">{`${span} · ${ASKED_FORMAT.format(new Date(request.created_at))}`}</p>
				</div>
				<Tag
					value="Vraag"
					tone="yellow"
					isPill
				/>
			</div>
			<div className="con-roster-panel-person">
				<Avatar
					src={person?.avatarUrl}
					size={32}
				/>
				<span className="con-roster-panel-person-text">
					<span className="body is-small">{person?.name}</span>
					<span className="body is-caption con-roster-panel-person-sub">{`Staat ${span.toLowerCase()} in het rooster`}</span>
				</span>
			</div>
			{request.reason && <Quote text={request.reason} />}
			<Alert
				variant="warning"
				value={warning}
			/>
			<div className="con-roster-panel-actions">
				<Button
					variant="outline"
					size="small"
					value="Laten staan"
					onClick={() => onDecide(false)}
				/>
				<Button
					size="small"
					value="Uit het rooster"
					onClick={() => onDecide(true)}
				/>
			</div>
		</>
	);
};

type GapPanelProps = {
	// The con, for its staff, who can come which day, and the minimum per block.
	convention: LoadedConvention;
	// The block that is short of people.
	gapBlock: ConventionBlock;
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
	convention,
	gapBlock,
	chosenStaffId,
	onChosenStaffChange,
	onAssign,
}: GapPanelProps) => {
	const { settings, staff } = convention;
	const day = findBlockDay(convention.days, gapBlock);
	const dayBlocks = day?.blocks ?? [];
	// The staff not in the block yet who can come that day.
	const candidates = staff.filter((person) => !gapBlock.staffIds.includes(person.id) && convention.canCome.get(`${person.id}:${gapBlock.dayId}`) !== false);
	const unsortedCandidates = candidates.map((person) => {
		const own = dayBlocks.filter((block) => block.staffIds.includes(person.id));
		const isNext = own.some((block) => block.endsAt.getTime() === gapBlock.startsAt.getTime() || block.startsAt.getTime() === gapBlock.endsAt.getTime());
		let description = `Nog niets op ${day ? formatWeekday(day).toLowerCase() : 'die dag'}`;

		if (day && own.length > 0) {
			description = `Staat er ${buildStaffDay(convention, person.id, day).text}${isNext ? ' · een blok langer' : ''}`;
		}

		return {
			person,
			description,
			order: (isNext ? 0 : 1) + (own.length > 0 ? 0 : 2),
		};
	});
	const sortedCandidates = unsortedCandidates.toSorted((first, second) => first.order - second.order);

	return (
		<>
			<div className="con-roster-panel-head">
				<div>
					<Title
						value={`${day ? formatWeekday(day) : ''} · ${formatTimeSpan(gapBlock.startsAt, gapBlock.endsAt)}`}
						size={3}
						element="h2"
					/>
					<p className="body is-caption con-roster-panel-sub">{day ? formatDayTitle(day) : ''}</p>
				</div>
				<Tag
					value={`${countShortBy(gapBlock, settings)} tekort`}
					tone="red"
					isPill
				/>
			</div>
			<p className="body is-small">Er staan nu</p>
			<div className="con-roster-panel-chips">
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

const RosterTab = ({
	convention,
	canEdit,
	contactName,
	onChange,
}: RosterTabProps) => {
	const { loaded, settings, days, staff, withdrawals, phase } = convention;
	const eventId = loaded.event.id;
	const [selection, setSelection] = useState<RosterSelection | undefined>(withdrawals[0]
		? {
			kind: 'request',
			id: withdrawals[0].id,
		}
		: undefined);
	const [chosenStaff, setChosenStaff] = useState<string>();
	const [newEntries, setNewEntries] = useState<Set<string>>(new Set());
	const [isReopenOpen, setIsReopenOpen] = useState(false);
	const [reopenUntil, setReopenUntil] = useState('');
	const blocks = days.flatMap((day) => day.blocks);
	const isOnTheDay = phase === 'on_the_day';
	// The Swedish date format is YYYY-MM-DD, the same as day.day, so this gives today's date in Dutch time.
	const isConToday = days.some((day) => day.day === new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' }));
	const rules = `Blokken van ${new Intl.NumberFormat('nl-NL').format(settings.block_minutes / 60)} uur · min. ${settings.min_per_block}, max. ${settings.max_per_block}`;

	const request = selection?.kind === 'request' ? withdrawals.find((item) => item.id === selection.id) : undefined;
	const gapBlock = selection?.kind === 'gap' ? blocks.find((block) => block.id === selection.blockId) : undefined;
	const hasPanel = canEdit && (request !== undefined || gapBlock !== undefined);

	const handleAdd = (block: ConventionBlock) => {
		setSelection({
			kind: 'gap',
			blockId: block.id,
		});
		setChosenStaff(undefined);
	};

	const handleDecide = async (remove: boolean) => {
		if (!request) {
			return;
		}

		const person = staff.find((item) => item.id === request.staff_id);
		const { error } = await getSupabase().rpc('decide_withdrawal', {
			target_withdrawal: request.id,
			remove,
		});

		if (error) {
			notify({
				title: 'Dat lukte niet. Probeer het opnieuw.',
				type: 'error',
			});
			return;
		}

		setSelection(undefined);
		notify({
			title: remove
				? `${person?.name ?? 'Deze persoon'} staat er niet meer in. De staff ziet het gat en kan het vullen.`
				: `${person?.name ?? 'Deze persoon'} blijft staan en krijgt een melding.`,
		});
		onChange();
	};

	const handleAssign = async () => {
		const person = staff.find((item) => String(item.id) === chosenStaff);

		if (!gapBlock || !person) {
			return;
		}

		const { error } = await getSupabase().rpc('assign_to_block', {
			target_block: gapBlock.id,
			target_staff: person.id,
		});

		if (error) {
			notify({
				title: 'Inplannen lukte niet. Misschien is het blok net vol of begonnen.',
				type: 'error',
			});
			return;
		}

		const day = findBlockDay(days, gapBlock);

		setNewEntries((current) => new Set([...current, `${gapBlock.id}:${person.id}`]));
		setSelection(undefined);
		setChosenStaff(undefined);
		notify({
			title: `${person.name} staat ${day ? formatWeekday(day).toLowerCase() : ''} tot ${formatTimeSpan(gapBlock.startsAt, gapBlock.endsAt).split(' – ')[1]}.${person.memberId ? ' Die krijgt een melding.' : ''}`,
		});
		onChange();
	};

	const handleReopen = async () => {
		if (!reopenUntil) {
			return;
		}

		const until = new Date(reopenUntil);
		const { error } = await getSupabase()
			.from('conventions')
			.update({ signup_closes_at: until.toISOString() })
			.eq('event_id', eventId);

		setIsReopenOpen(false);

		if (error) {
			notify({
				title: 'Openzetten lukte niet. Probeer het opnieuw.',
				type: 'error',
			});
			return;
		}

		notify({ title: `De staff kiest weer zelf, tot ${MOMENT_FORMAT.format(until)}.` });
		onChange();
	};

	const firstGap = blocks.find((block) => countShortBy(block, settings) > 0);
	const firstGapDay = firstGap ? findBlockDay(days, firstGap) : undefined;
	let staffNotice = { title: 'Het rooster staat vast', value: `Een gat vullen kan nog. Eruit? Dat vraag je ${contactName ?? 'het event-team'}.` };

	if (phase === 'open' && settings.signup_closes_at) {
		staffNotice = {
			title: `Inschrijven kan tot ${MOMENT_FORMAT.format(new Date(settings.signup_closes_at))}`,
			value: 'Kies blokken van 2 uur. Tot dan wijzig je ze zelf; daarna staat het rooster vast.',
		};
	} else if (isOnTheDay) {
		staffNotice = {
			title: 'Het is con-dag',
			value: 'Wat begonnen of geweest is, ligt vast.',
		};
	}

	return (
		<div className="con-roster">
			{canEdit && (
				<div className="con-roster-phase">
					{phase === 'open' && (
						<>
							<Tag
								value="Open"
								tone="good"
								isPill
							/>
							<p className="body is-small con-roster-phase-text">
								{settings.signup_closes_at
									? `Inschrijven kan tot ${MOMENT_FORMAT.format(new Date(settings.signup_closes_at))}. De staff kiest en wijzigt zelf.`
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
							<p className="body is-small con-roster-phase-text">
								{`Sinds ${settings.signup_closes_at ? formatFixedSince(settings.signup_closes_at) : ''}. De staff vult alleen nog een gat; eruit gaat via jou.`}
							</p>
						</>
					)}
					{isOnTheDay && (
						<>
							<Tag
								value="Con-dag"
								tone="purple"
								isPill
							/>
							<p className="body is-small con-roster-phase-text">Wat begonnen of geweest is, ligt vast. Wat komt, pas jij nog aan.</p>
						</>
					)}
					<span className="body is-caption con-roster-phase-rules">{rules}</span>
					{phase === 'fixed' && (
						<Button
							variant="outline"
							size="small"
							value="Weer openzetten"
							onClick={() => setIsReopenOpen(true)}
						/>
					)}
				</div>
			)}

			{!canEdit && (
				<div className={classNames('con-notice', phase === 'open' && 'is-open')}>
					<Icon name={phase === 'open' ? 'clock' : 'lock'} />
					<p className="body is-small con-notice-text">
						<strong className="con-notice-title">{staffNotice.title}</strong>
						{staffNotice.value}
					</p>
				</div>
			)}

			{canEdit && firstGap && firstGapDay && (
				<Alert
					variant="error"
					value={`${formatWeekday(firstGapDay)} ${formatTimeSpan(firstGap.startsAt, firstGap.endsAt)} heeft ${countShortBy(firstGap, settings) === 1 ? '1 persoon' : `${countShortBy(firstGap, settings)} mensen`} te weinig.`}
				/>
			)}

			{days.length === 0 && <p className="body is-small">Nog geen dagen. Zet de dagen en openingstijden bij Aanpassen; daarna komen de blokken.</p>}

			{days.length > 0 && (
				<Columns>
					<Column
						span={{
							default: 12,
							desktop: hasPanel ? 8 : 12,
						}}
					>
						<Roster items={buildRosterDays(convention, gapBlock?.id, newEntries, canEdit ? handleAdd : undefined)} />
					</Column>
					{hasPanel && (
						<Column
							span={{
								default: 12,
								desktop: 4,
							}}
							className="con-roster-panel"
						>
							<Card variant="outline">
								{request && (
									<RequestPanel
										convention={convention}
										request={request}
										onDecide={handleDecide}
									/>
								)}
								{gapBlock && (
									<GapPanel
										convention={convention}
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

			{canEdit && !hasPanel && firstGap && (
				<Button
					value="Inplannen"
					isWide
					onClick={() => handleAdd(firstGap)}
				/>
			)}

			{!canEdit && convention.ownStaffId !== undefined && (
				<div className="con-roster-actions">
					{isConToday && (
						<Button
							value="Kaart scannen"
							icon="search"
							url={buildScannerUrl(eventId)}
						/>
					)}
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
			)}

			<Modal
				open={isReopenOpen}
				onOpenChange={setIsReopenOpen}
				title="Weer openzetten"
				text="De staff kiest en wijzigt de blokken weer zelf, tot het moment dat je kiest. Daarna staat het rooster weer vast."
				confirmLabel="Openzetten"
				isConfirmDisabled={!reopenUntil || new Date(reopenUntil) <= new Date()}
				onConfirm={handleReopen}
			>
				<Field label="Inschrijven kan tot">
					<TextInput
						type="datetime-local"
						size="small"
						value={reopenUntil}
						onChange={(change) => setReopenUntil(change.target.value)}
					/>
				</Field>
			</Modal>
		</div>
	);
};

export default RosterTab;
