'use client';

// OwnBlocksPage is "Evenementen › Mijn blokken", at /dashboard/evenementen/mijn-blokken/?id=…, for someone on a con's
// staff: per day, can you come, and which blocks. While the roster is open you choose and change freely (a full block
// cannot be picked); once it is fixed you can only fill a gap, and getting out is a request ("Ik kan toch niet").

import { useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { conventionQuery } from '@/data/events/convention';
import type { ConventionBlock, ConventionDay, ConventionSettings, LoadedConvention } from '@/data/events/convention';
import { useChooseBlocks, useRequestWithdrawal } from '@/data/events/roster';
import { useDashboard } from '@/hooks/useDashboard';
import { buildEventPageUrl, EVENTS_URL } from '@/lib/events/buildEventUrls';
import { buildStaffDay, countShortBy } from '@/lib/events/calculateRoster';
import { formatDate, formatTimeSpan, formatWeekday } from '@/lib/formatDates';
import Button from '@/materials/basics/Button/Button';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import Modal from '@/materials/components/Modal/Modal';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import RosterNotice from '@/materials/dashboard/events/RosterNotice/RosterNotice';
import Roster from '@/materials/dashboard/Roster/Roster';
import type { RosterDay, RosterPerson } from '@/materials/dashboard/Roster/Roster';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import Field from '@/materials/forms/Field/Field';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import Switch from '@/materials/forms/Switch/Switch';
import TextInput from '@/materials/forms/TextInput/TextInput';

// What the viewer is choosing for one day before saving.
type OwnShiftDraft = {
	// Whether they can come that day ("Ik kan op zaterdag").
	canCome: boolean;
	// The blocks they tick.
	blockIds: Set<number>;
};

// A stretch of the viewer's own blocks on one day, that they can ask to get out of.
type BlockStretch = {
	// A key that stays the same for the stretch: its day and first block.
	key: string;
	// When it is ("Zaterdag 10:00 – 14:00").
	label: string;
	// How many blocks ("Eén blok", "2 blokken").
	description: string;
	// The blocks of the stretch.
	blockIds: number[];
	// Whether the viewer already asked to get out of it.
	isAsked: boolean;
};

// What the viewer has chosen on a day so far: from the roster, until they change it.
const buildShiftDraft = (convention: LoadedConvention, day: ConventionDay): OwnShiftDraft => {
	const ownId = convention.ownStaffId ?? -1;
	const blockIds = new Set(day.blocks.filter((block) => block.staffIds.includes(ownId)).map((block) => block.id));

	return {
		canCome: convention.canCome.get(`${ownId}:${day.id}`) ?? true,
		blockIds,
	};
};

// Whether the viewer changed anything on the day since it was saved.
const isShiftDraftChanged = (current: OwnShiftDraft, saved: OwnShiftDraft): boolean => {
	if (current.canCome !== saved.canCome || current.blockIds.size !== saved.blockIds.size) {
		return true;
	}

	for (const blockId of current.blockIds) {
		if (!saved.blockIds.has(blockId)) {
			return true;
		}
	}

	return false;
};

// Whether a block can be ticked or unticked now. A block that started is fixed for everyone. Open: any block that is
// not full, and leaving your own. Fixed: only joining a gap; your own blocks are locked (leaving is a request).
const canToggleBlock = (block: ConventionBlock, current: OwnShiftDraft, saved: OwnShiftDraft, isOpen: boolean, settings: ConventionSettings): boolean => {
	const isMine = saved.blockIds.has(block.id);

	if (block.hasStarted || !current.canCome) {
		return false;
	}

	if (isOpen) {
		return isMine || block.staffIds.length < settings.max_per_block;
	}

	return !isMine && countShortBy(block, settings) > 0;
};

// The minutes of the blocks the viewer ticked on the day, for "Opslaan · 4 uur op zaterdag".
const countDraftMinutes = (day: ConventionDay, current: OwnShiftDraft): number => {
	let minutes = 0;

	for (const block of day.blocks) {
		if (current.blockIds.has(block.id)) {
			minutes += (block.endsAt.getTime() - block.startsAt.getTime()) / 60000;
		}
	}

	return minutes;
};

// The day as the roster draws it for the viewer: their own chip ("Jij") first in a block they ticked, a gap only once
// the roster is fixed, and a box to tick on every block they may change now.
const buildOwnRosterDay = (
	convention: LoadedConvention,
	day: ConventionDay,
	current: OwnShiftDraft,
	canToggle: (block: ConventionBlock) => boolean,
	onToggle: (block: ConventionBlock, checked: boolean) => void,
): RosterDay => {
	const { settings, staff, phase } = convention;
	const ownId = convention.ownStaffId ?? -1;
	const isOpen = phase === 'open';
	const ownChip = staff.find((person) => person.id === ownId);

	return {
		title: '',
		label: formatWeekday(day),
		blocks: day.blocks.map((block) => {
			const isChosen = current.blockIds.has(block.id);
			const otherIds = block.staffIds.filter((staffId) => staffId !== ownId);
			const others = otherIds
				.map((staffId) => staff.find((person) => person.id === staffId))
				.filter((person) => person !== undefined);
			const people: RosterPerson[] = others.map((person) => ({
				name: person.name,
				avatarUrl: person.avatarUrl,
			}));

			if (isChosen && ownChip) {
				people.unshift({
					name: 'Jij',
					variant: 'me',
					avatarUrl: ownChip.avatarUrl,
				});
			}

			const isToggleable = canToggle(block);
			let period: 'now' | 'past' | undefined;

			if (block.isOver) {
				period = 'past';
			} else if (block.hasStarted) {
				period = 'now';
			}

			return {
				id: String(block.id),
				time: formatTimeSpan(block.startsAt, block.endsAt),
				people,
				isMine: isChosen,
				shortBy: isOpen ? 0 : Math.max(settings.min_per_block - people.length, 0),
				period,
				isLocked: !isOpen && !isToggleable,
				isChecked: isChosen,
				onCheckedChange: isToggleable ? (checked: boolean) => onToggle(block, checked) : undefined,
			};
		}),
	};
};

// The viewer's own stretches of blocks that have not started, per day, for "Ik kan toch niet".
const findOwnStretches = (convention: LoadedConvention): BlockStretch[] => {
	const ownId = convention.ownStaffId ?? -1;
	const stretches: BlockStretch[] = [];

	for (const day of convention.days) {
		const { stretches: dayStretches, blocks } = buildStaffDay(convention, ownId, day);

		for (const stretch of dayStretches) {
			const inside = blocks.filter((block) => !block.hasStarted && block.startsAt >= stretch.startsAt && block.endsAt <= stretch.endsAt);
			const first = inside[0];
			const last = inside.at(-1);

			if (!first || !last) {
				continue;
			}

			stretches.push({
				key: `${day.id}-${first.id}`,
				label: `${formatWeekday(day)} ${formatTimeSpan(first.startsAt, last.endsAt)}`,
				description: inside.length === 1 ? 'Eén blok' : `${inside.length} blokken`,
				blockIds: inside.map((block) => block.id),
				isAsked: convention.withdrawals.some((request) => new Date(request.starts_at) <= first.startsAt && new Date(request.ends_at) >= last.endsAt),
			});
		}
	}

	return stretches;
};

type WithdrawalDialogProps = {
	// Whether the dialog is open.
	open: boolean;
	// The viewer's own stretches that have not started.
	stretches: BlockStretch[];
	// Who decides it, named in the dialog and in the notification.
	contactName: string;
	// Called when the dialog closes without sending.
	onClose: () => void;
	// Called once the request is sent.
	onSent: () => void;
};

// "Toch niet kunnen?": which stretch of blocks, and why (not required). The event team decides; until then the viewer
// stays on the roster.
const WithdrawalDialog = ({
	open,
	stretches,
	contactName,
	onClose,
	onSent,
}: WithdrawalDialogProps) => {
	const requestWithdrawal = useRequestWithdrawal();
	const [askedStretch, setAskedStretch] = useState<string>();
	const [reason, setReason] = useState('');

	const handleAsk = () => {
		const stretch = stretches.find((item) => item.key === askedStretch);

		if (!stretch) {
			return;
		}

		requestWithdrawal.mutate({
			blockIds: stretch.blockIds,
			reason: reason.trim() || undefined,
			contactName,
		}, {
			onSuccess: () => {
				setReason('');
				setAskedStretch(undefined);
				onSent();
			},
		});
	};

	return (
		<Modal
			open={open}
			onClose={onClose}
			title="Toch niet kunnen?"
			text={`${contactName} krijgt het te zien. Tot het geregeld is, sta je erop.`}
			confirmLabel="Versturen"
			isConfirmDisabled={!askedStretch}
			isConfirmPending={requestWithdrawal.isPending}
			onConfirm={handleAsk}
		>
			<RadioGroup
				variant="card"
				ariaLabel="Welke blokken"
				value={askedStretch ?? ''}
				onValueChange={setAskedStretch}
				items={stretches.map((stretch) => ({
					value: stretch.key,
					label: stretch.label,
					description: stretch.isAsked ? `${stretch.description} · al gevraagd` : stretch.description,
					disabled: stretch.isAsked,
				}))}
			/>
			<Field label="Waarom (niet verplicht)">
				<TextInput
					size="small"
					maxLength={200}
					value={reason}
					onChange={(change) => setReason(change.target.value)}
				/>
			</Field>
		</Modal>
	);
};

type OwnBlocksDayProps = {
	// The con, with the viewer on its staff.
	convention: LoadedConvention;
	// The day shown, as its place among the con's days.
	dayIndex: number;
	// Called with another day from the day switch.
	onDayIndexChange: (dayIndex: number) => void;
	// What the viewer changed on the day before saving. Defaults to none: the day as saved.
	draft?: OwnShiftDraft;
	// Called with the day as the viewer changes it, or undefined to start again from what is saved.
	onDraftChange: (draft?: OwnShiftDraft) => void;
};

// One day of "Mijn blokken": the day switch, the notice about the roster, "Ik kan op <dag>", the blocks to tick, and
// "Opslaan" or "Ik kan toch niet". Saving while the viewer can come goes on to the roster.
const OwnBlocksDay = ({
	convention,
	dayIndex,
	onDayIndexChange,
	draft,
	onDraftChange,
}: OwnBlocksDayProps) => {
	const router = useRouter();
	const chooseBlocks = useChooseBlocks();
	const [isAskOpen, setIsAskOpen] = useState(false);
	const { loaded, settings, days, phase, staff } = convention;
	const day = days[dayIndex];
	const ownId = convention.ownStaffId ?? -1;
	const isOpen = phase === 'open';
	const contactName = staff.find((person) => person.memberId === loaded.event.created_by)?.name ?? 'het event-team';

	if (!day) {
		return (
			<EmptyState
				amelia="peeking"
				title="Nog geen dagen"
				text="De event manager zet de dagen en de blokken klaar. Je krijgt een melding."
			/>
		);
	}

	const current = draft ?? buildShiftDraft(convention, day);
	const saved = buildShiftDraft(convention, day);
	const weekday = formatWeekday(day).toLowerCase();
	const ownBlocksSaved = day.blocks.filter((block) => saved.blockIds.has(block.id));
	const hasOwnFutureBlocks = days.some((item) => item.blocks.some((block) => block.staffIds.includes(ownId) && !block.hasStarted));
	const hasChanged = isShiftDraftChanged(current, saved);
	const minutes = countDraftMinutes(day, current);
	const hours = new Intl.NumberFormat('nl-NL').format(minutes / 60);
	const saveLabel = current.canCome && minutes > 0 ? `Opslaan · ${hours} uur op ${weekday}` : 'Opslaan';

	const handleToggle = (block: ConventionBlock, checked: boolean) => {
		const blockIds = new Set(current.blockIds);

		if (checked) {
			blockIds.add(block.id);
		} else {
			blockIds.delete(block.id);
		}

		onDraftChange({
			...current,
			blockIds,
		});
	};

	const handleSave = () => chooseBlocks.mutate({
		day,
		canCome: current.canCome,
		blockIds: current.blockIds,
		contactName,
	}, {
		onSuccess: () => {
			if (current.canCome) {
				router.push(buildEventPageUrl(loaded.event.id, 'rooster'));
				return;
			}

			onDraftChange(undefined);
		},
		onError: () => onDraftChange(undefined),
	});

	const rosterDay = buildOwnRosterDay(convention, day, current, (block) => canToggleBlock(block, current, saved, isOpen, settings), handleToggle);

	return (
		<>
			<div className="own-blocks-stack">
				{days.length > 1 && (
					<SegmentedControl
						items={days.map((item, index) => ({
							value: String(index),
							label: formatWeekday(item),
						}))}
						value={String(dayIndex)}
						ariaLabel="Dag"
						onValueChange={(index) => {
							onDayIndexChange(Number(index));
							onDraftChange(undefined);
						}}
					/>
				)}

				{isOpen && (
					<RosterNotice
						icon="clock"
						title={settings.signup_closes_at ? `Inschrijven kan tot ${formatDate(settings.signup_closes_at, 'weekdayDayTime')}` : 'Inschrijven kan tot de con begint'}
						text="Kies blokken van 2 uur. Tot dan wijzig je ze zelf; daarna staat het rooster vast."
						isOpen
					/>
				)}
				{!isOpen && (
					<RosterNotice
						icon="lock"
						title="Het rooster staat vast"
						text={`Een gat vullen kan nog. Eruit? Dat vraag je ${contactName}.`}
					/>
				)}

				<Card variant="outline">
					<Switch
						label={`Ik kan op ${weekday}`}
						description={current.canCome ? 'Uit: je staat die dag niet in het rooster' : `${contactName} ziet in Staff dat je ${weekday} niet kunt`}
						checked={current.canCome}
						disabled={!isOpen && ownBlocksSaved.length > 0}
						onCheckedChange={(canCome) => onDraftChange({
							canCome,
							blockIds: canCome ? current.blockIds : new Set(),
						})}
					/>
				</Card>

				{!current.canCome && <p className="body is-small">Kun je toch? Zet hem weer aan en kies je blokken.</p>}

				{current.canCome && <Roster items={[rosterDay]} />}

				<div className="own-blocks-actions">
					{(isOpen || hasChanged) && (
						<Button
							value={saveLabel}
							disabled={!hasChanged}
							isPending={chooseBlocks.isPending}
							onClick={handleSave}
						/>
					)}
					{!isOpen && hasOwnFutureBlocks && (
						<Button
							variant="outline"
							value="Ik kan toch niet"
							onClick={() => setIsAskOpen(true)}
						/>
					)}
				</div>
			</div>

			<WithdrawalDialog
				open={isAskOpen}
				stretches={findOwnStretches(convention)}
				contactName={contactName}
				onClose={() => setIsAskOpen(false)}
				onSent={() => {
					setIsAskOpen(false);
					onDraftChange(undefined);
				}}
			/>
		</>
	);
};

// The event team decides a request "Ik kan toch niet". The database checks every choice again (choose_blocks,
// request_withdrawal), so the rules on this page only shape the screen.
const OwnBlocksPage = () => {
	const searchParams = useSearchParams();
	const eventId = Number(searchParams.get('id'));
	const { own } = useDashboard();
	const ownBlocks = useQuery({
		...conventionQuery(eventId, own.id),
		// "Mijn blokken" is for the con's staff: for anyone else the con counts as missing.
		select: (convention) => (convention?.ownStaffId === undefined ? null : convention),
	});
	const [dayIndex, setDayIndex] = useState(0);
	const [draft, setDraft] = useState<OwnShiftDraft>();
	const eventName = ownBlocks.data?.loaded.event.name;
	const blockMinutes = ownBlocks.data?.settings.block_minutes ?? 0;
	const hasDay = ownBlocks.data?.days[dayIndex] !== undefined;
	// The line under the title: the con, and once it has days how long its blocks are.
	let factText = eventName;

	if (eventName && hasDay) {
		factText = `${eventName} · blokken van ${new Intl.NumberFormat('nl-NL').format(blockMinutes / 60)} uur`;
	}

	return (
		<div className="own-blocks">
			<DashboardPage
				title="Mijn blokken"
				facts={factText ? [{ text: factText }] : []}
				isOwn
				query={ownBlocks}
				failedText="Je blokken zijn niet geladen."
				missing={{
					title: 'Je staat niet in de staff van deze con',
					text: 'Wil je helpen op de stand? Vraag het de event manager.',
					action: {
						value: 'Naar het overzicht',
						url: EVENTS_URL,
					},
				}}
			>
				{(convention) => (
					<OwnBlocksDay
						convention={convention}
						dayIndex={dayIndex}
						onDayIndexChange={setDayIndex}
						draft={draft}
						onDraftChange={setDraft}
					/>
				)}
			</DashboardPage>
		</div>
	);
};

export default OwnBlocksPage;
