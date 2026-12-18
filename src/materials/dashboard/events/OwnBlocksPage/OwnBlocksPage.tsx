'use client';

// OwnBlocksPage is "Evenementen › Mijn blokken", at /dashboard/evenementen/mijn-blokken/?id=…, for someone on a con's
// staff: per day, can you come, and which blocks. While the roster is open you choose and change freely (a full block
// cannot be picked); once it is fixed you can only fill a gap, and getting out is a request ("Ik kan toch niet").

import { useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { conEditionQuery } from '@/data/events/conEdition';
import type { ConEditionBlock, ConEditionDay, ConEditionSettings, LoadedConEdition } from '@/data/events/conEdition';
import { useChooseBlocks, useRequestWithdrawal } from '@/data/events/roster';
import { useDashboard } from '@/hooks/useDashboard';
import { buildEventPageUrl, EVENTS_URL } from '@/lib/events/buildEventUrls';
import { buildRosterCalendar } from '@/lib/events/buildRosterCalendar';
import { buildStaffDay, countShortBy } from '@/lib/events/calculateRoster';
import { formatDate, formatTimeSpan, formatWeekday } from '@/lib/formatDates';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import Modal from '@/materials/components/Modal/Modal';
import type { HeaderAction } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import DayCalendar from '@/materials/dashboard/DayCalendar/DayCalendar';
import RosterNotice from '@/materials/dashboard/events/RosterNotice/RosterNotice';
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
const buildShiftDraft = (edition: LoadedConEdition, day: ConEditionDay): OwnShiftDraft => {
	const ownId = edition.ownStaffId ?? -1;
	const blockIds = new Set(day.blocks.filter((block) => block.staffIds.includes(ownId)).map((block) => block.id));

	return {
		canCome: edition.canCome.get(`${ownId}:${day.id}`) ?? true,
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
const canToggleBlock = (block: ConEditionBlock, current: OwnShiftDraft, saved: OwnShiftDraft, isOpen: boolean, settings: ConEditionSettings): boolean => {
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
const countDraftMinutes = (day: ConEditionDay, current: OwnShiftDraft): number => {
	let minutes = 0;

	for (const block of day.blocks) {
		if (current.blockIds.has(block.id)) {
			minutes += (block.endsAt.getTime() - block.startsAt.getTime()) / 60000;
		}
	}

	return minutes;
};

// The viewer's own stretches of blocks that have not started, per day, for "Ik kan toch niet".
const findOwnStretches = (edition: LoadedConEdition): BlockStretch[] => {
	const ownId = edition.ownStaffId ?? -1;
	const stretches: BlockStretch[] = [];

	for (const day of edition.days) {
		const { stretches: dayStretches, blocks } = buildStaffDay(edition, ownId, day);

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
				isAsked: edition.withdrawals.some((request) => new Date(request.starts_at) <= first.startsAt && new Date(request.ends_at) >= last.endsAt),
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
					maxLength={200}
					value={reason}
					onChange={(change) => setReason(change.target.value)}
				/>
			</Field>
		</Modal>
	);
};

// Who decides a request to get out: the con's maker when they are on its staff, else the event team.
const findContactName = (edition: LoadedConEdition): string => edition.staff.find((person) => person.memberId === edition.loaded.event.created_by)?.name ?? 'het event-team';

type OwnBlocksDayProps = {
	// The con, with the viewer on its staff.
	edition: LoadedConEdition;
	// The day shown, as its place among the con's days.
	dayIndex: number;
	// Called with another day from the day switch.
	onDayIndexChange: (dayIndex: number) => void;
	// The day as the viewer has it now: what is saved, with what they changed.
	current: OwnShiftDraft;
	// The day as it is saved.
	saved: OwnShiftDraft;
	// Called with the day as the viewer changes it.
	onDraftChange: (draft: OwnShiftDraft) => void;
};

// One day of "Mijn blokken": the day switch, the notice about the roster, "Ik kan op <dag>", and the day as a calendar
// with the programme beside the blocks to tick.
const OwnBlocksDay = ({
	edition,
	dayIndex,
	onDayIndexChange,
	current,
	saved,
	onDraftChange,
}: OwnBlocksDayProps) => {
	const { settings, days, phase } = edition;
	const day = days[dayIndex];
	const isOpen = phase === 'open';
	const contactName = findContactName(edition);

	if (!day) {
		return null;
	}

	const weekday = formatWeekday(day).toLowerCase();
	const hasOwnBlocksSaved = day.blocks.some((block) => saved.blockIds.has(block.id));

	const handleToggle = (block: ConEditionBlock, checked: boolean) => {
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

	return (
		<div className="own-blocks-stack">
			{days.length > 1 && (
				<SegmentedControl
					items={days.map((item, index) => ({
						value: String(index),
						label: formatWeekday(item),
					}))}
					value={String(dayIndex)}
					ariaLabel="Dag"
					onValueChange={(index) => onDayIndexChange(Number(index))}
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

			<Switch
				label={`Ik kan op ${weekday}`}
				description={current.canCome ? 'Uit: je staat die dag niet in het rooster' : `${contactName} ziet in Staff dat je ${weekday} niet kunt`}
				checked={current.canCome}
				disabled={!isOpen && hasOwnBlocksSaved}
				onCheckedChange={(canCome) => onDraftChange({
					canCome,
					blockIds: canCome ? current.blockIds : new Set(),
				})}
			/>

			{!current.canCome && <p className="body is-small">Kun je toch? Zet hem weer aan en kies je blokken.</p>}

			{current.canCome && (
				<DayCalendar
					{...buildRosterCalendar(edition, day, 'blocks', {
						now: new Date(),
						hasProgramme: true,
						choice: {
							blockIds: current.blockIds,
							canToggle: (block) => canToggleBlock(block, current, saved, isOpen, settings),
							onToggle: handleToggle,
						},
					})}
				/>
			)}
		</div>
	);
};

// The header's buttons for the day: "Opslaan" with the hours ticked while the roster is open or something changed, and
// "Ik kan toch niet" once it is fixed and the viewer still has blocks to come.
const buildOwnBlocksActions = (
	edition: LoadedConEdition,
	day: ConEditionDay,
	current: OwnShiftDraft,
	saved: OwnShiftDraft,
	isSaving: boolean,
	onSave: () => void,
	onAsk: () => void,
): HeaderAction[] => {
	const ownId = edition.ownStaffId ?? -1;
	const isOpen = edition.phase === 'open';
	const hasChanged = isShiftDraftChanged(current, saved);
	const minutes = countDraftMinutes(day, current);
	const hours = new Intl.NumberFormat('nl-NL').format(minutes / 60);
	const hasOwnFutureBlocks = edition.days.some((item) => item.blocks.some((block) => block.staffIds.includes(ownId) && !block.hasStarted));
	const actions: HeaderAction[] = [];

	if (!isOpen && hasOwnFutureBlocks) {
		actions.push({
			value: 'Ik kan toch niet',
			variant: 'outline',
			onClick: onAsk,
		});
	}

	if (isOpen || hasChanged) {
		actions.push({
			value: current.canCome && minutes > 0 ? `Opslaan · ${hours} uur op ${formatWeekday(day).toLowerCase()}` : 'Opslaan',
			disabled: !hasChanged,
			isPending: isSaving,
			onClick: onSave,
		});
	}

	return actions;
};

// The event team decides a request "Ik kan toch niet". The database checks every choice again (choose_blocks,
// request_withdrawal), so the rules on this page only shape the screen.
const OwnBlocksPage = () => {
	const searchParams = useSearchParams();
	const router = useRouter();
	const eventId = Number(searchParams.get('id'));
	const { own } = useDashboard();
	const chooseBlocks = useChooseBlocks();
	const ownBlocks = useQuery({
		...conEditionQuery(eventId, own.id),
		// "Mijn blokken" is for the con's staff: for anyone else the con counts as missing.
		select: (edition) => (edition?.ownStaffId === undefined ? null : edition),
	});
	const [dayIndex, setDayIndex] = useState(0);
	const [draft, setDraft] = useState<OwnShiftDraft>();
	const [isAskOpen, setIsAskOpen] = useState(false);
	const edition = ownBlocks.data ?? undefined;
	const day = edition?.days[dayIndex];
	const saved = edition && day ? buildShiftDraft(edition, day) : undefined;
	const current = draft ?? saved;
	const eventName = edition?.loaded.event.name;
	// The line under the title: the con, and once it has days how long its blocks are.
	let factText = eventName;

	if (edition && eventName && day) {
		factText = `${eventName} · blokken van ${new Intl.NumberFormat('nl-NL').format(edition.settings.block_minutes / 60)} uur`;
	}

	// Saving while the viewer can come goes on to the roster.
	const handleSave = () => {
		if (!edition || !day || !current) {
			return;
		}

		chooseBlocks.mutate({
			day,
			canCome: current.canCome,
			blockIds: current.blockIds,
			contactName: findContactName(edition),
		}, {
			onSuccess: () => {
				if (current.canCome) {
					router.push(buildEventPageUrl(edition.loaded.event.id, 'rooster'));
					return;
				}

				setDraft(undefined);
			},
			onError: () => setDraft(undefined),
		});
	};

	return (
		<div className="own-blocks">
			<DashboardPage
				title="Mijn blokken"
				facts={factText ? [{ text: factText }] : []}
				isOwn
				query={ownBlocks}
				failedText="Je blokken zijn niet geladen."
				actions={edition && day && current && saved ? buildOwnBlocksActions(edition, day, current, saved, chooseBlocks.isPending, handleSave, () => setIsAskOpen(true)) : []}
				missing={{
					title: 'Je staat niet in de staff van deze con',
					text: 'Wil je helpen op de stand? Vraag het de event manager.',
					action: {
						value: 'Naar het overzicht',
						url: EVENTS_URL,
					},
				}}
			>
				{(loadedEdition) => (
					<>
						{(!current || !saved) && (
							<EmptyState
								amelia="peeking"
								title="Nog geen dagen"
								text="De event manager zet de dagen en de blokken klaar. Je krijgt een melding."
							/>
						)}
						{current && saved && (
							<OwnBlocksDay
								edition={loadedEdition}
								dayIndex={dayIndex}
								onDayIndexChange={(index) => {
									setDayIndex(index);
									setDraft(undefined);
								}}
								current={current}
								saved={saved}
								onDraftChange={setDraft}
							/>
						)}
						<WithdrawalDialog
							open={isAskOpen}
							stretches={findOwnStretches(loadedEdition)}
							contactName={findContactName(loadedEdition)}
							onClose={() => setIsAskOpen(false)}
							onSent={() => {
								setIsAskOpen(false);
								setDraft(undefined);
							}}
						/>
					</>
				)}
			</DashboardPage>
		</div>
	);
};

export default OwnBlocksPage;
