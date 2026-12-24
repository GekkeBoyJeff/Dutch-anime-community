'use client';

import { useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { capitalize } from '@/lib/capitalize';
import { MILLISECONDS_PER_MINUTE } from '@/lib/durations';
import { formatDate, formatDateTitle, formatTimeOfDay, formatTimeSpan } from '@/lib/formatDates';
import { formatHours } from '@/lib/formatHours';
import { buildEventPageUrl, EVENTS_URL } from '@/lib/urls/buildEventUrls';
import Alert from '@/materials/basics/Alert/Alert';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import FactList from '@/materials/components/FactList/FactList';
import ListItem from '@/materials/components/ListItem/ListItem';
import Modal from '@/materials/components/Modal/Modal';
import type { HeaderAction } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import DayCalendar from '@/materials/dashboard/DayCalendar/DayCalendar';
import Quote from '@/materials/dashboard/Quote/Quote';
import SidePanel from '@/materials/dashboard/SidePanel/SidePanel';
import CheckboxGroup from '@/materials/forms/CheckboxGroup/CheckboxGroup';
import Field from '@/materials/forms/Field/Field';
import SegmentedControl from '@/materials/forms/SegmentedControl/SegmentedControl';
import Switch from '@/materials/forms/Switch/Switch';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { AvailabilityDraft, DayPresence } from '@/modules/events/components/AvailabilityForm/AvailabilityForm';
import AvailabilityForm from '@/modules/events/components/AvailabilityForm/AvailabilityForm';
import type { ConEditionBlock, ConEditionDay, ConEditionSettings, LoadedConEdition } from '@/modules/events/data/conEdition';
import { conEditionQuery } from '@/modules/events/data/conEdition';
import { useChooseBlocks, usePassAvailability, useRemoveRequest, useRequestWithdrawal } from '@/modules/events/data/roster';
import { buildRosterCalendar } from '@/modules/events/lib/buildRosterCalendar';
import { buildRosterNotice } from '@/modules/events/lib/buildRosterNotice';
import { buildRosterPhaseTag } from '@/modules/events/lib/buildRosterPhaseTag';
import { buildStaffDay, countShortBy, findOwnRequest, isRosterHidden } from '@/modules/events/lib/calculateRoster';
import { findContactName } from '@/modules/events/lib/findContactName';
import { formatBlockCount } from '@/modules/events/lib/formatBlockCount';
import { formatRequestTime } from '@/modules/events/lib/formatRequestTime';
import { formatSignupDeadline } from '@/modules/events/lib/formatSignupDeadline';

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
	// How many blocks ("1 blok", "2 blokken").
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

// How long the viewer stands on the stand with the blocks they ticked on the day: "4 uur op zaterdag". Undefined
// without any.
const formatDraftHours = (day: ConEditionDay, current: OwnShiftDraft): string | undefined => {
	let minutes = 0;

	for (const block of day.blocks) {
		if (current.blockIds.has(block.id)) {
			minutes += (block.endsAt.getTime() - block.startsAt.getTime()) / MILLISECONDS_PER_MINUTE;
		}
	}

	return minutes > 0 ? `${formatHours(minutes)} op ${formatDate(day.date, 'weekday')}` : undefined;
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
				label: `${formatDateTitle(day.date, 'weekday')} ${formatTimeSpan(first.startsAt, last.endsAt)}`,
				description: formatBlockCount(inside.length),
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

// "Toch niet kunnen?": which stretches of blocks, one or more and also of several days, and why (not required). The event
// team decides about each; until then the viewer stays on the roster.
const WithdrawalDialog = ({
	open,
	stretches,
	contactName,
	onClose,
	onSent,
}: WithdrawalDialogProps) => {
	const requestWithdrawal = useRequestWithdrawal();
	const [askedKeys, setAskedKeys] = useState<string[]>([]);
	const [reason, setReason] = useState('');
	const asked = stretches.filter((stretch) => askedKeys.includes(stretch.key));

	const handleAsk = () => requestWithdrawal.mutate({
		blockIds: asked.flatMap((stretch) => stretch.blockIds),
		reason: reason.trim() || undefined,
		contactName,
	}, {
		onSuccess: () => {
			setReason('');
			setAskedKeys([]);
			onSent();
		},
	});

	return (
		<Modal
			open={open}
			onClose={onClose}
			title="Toch niet kunnen?"
			text="Vink aan welke blokken niet lukken. Meer tegelijk mag."
			confirmLabel="Versturen"
			isConfirmDisabled={asked.length === 0}
			isConfirmPending={requestWithdrawal.isPending}
			onConfirm={handleAsk}
		>
			<CheckboxGroup
				variant="card"
				ariaLabel="Welke blokken"
				value={askedKeys}
				onValueChange={setAskedKeys}
				items={stretches.map((stretch) => ({
					value: stretch.key,
					label: stretch.label,
					description: stretch.isAsked ? `${stretch.description} · al gevraagd` : stretch.description,
					disabled: stretch.isAsked,
				}))}
			/>
			<Field
				label="Waarom (niet verplicht)"
				description={`${capitalize(contactName)} krijgt het te zien. Tot het geregeld is, sta je erop.`}
			>
				<TextInput
					maxLength={200}
					value={reason}
					onChange={(change) => setReason(change.target.value)}
				/>
			</Field>
		</Modal>
	);
};

// The day the page opens on: the one the notice is about (a request, its answer, a block the viewer was put in), else
// the first.
const findFirstDayIndex = (edition: LoadedConEdition): number => {
	const request = findOwnRequest(edition) ?? edition.ownAnswers[0];
	const isNoticeDay = (block: ConEditionBlock): boolean => (request
		? block.startsAt.getTime() === new Date(request.starts_at).getTime()
		: edition.ownPlannedBlockIds.has(block.id));

	return Math.max(edition.days.findIndex((day) => day.blocks.some(isNoticeDay)), 0);
};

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

// One day of "Mijn blokken": the day switch, the notice about the roster, "Ik kan op <dag>" (once the roster is fixed
// only for who said no, to say yes after all), and the day as a calendar with the programme beside the blocks to tick.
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

	const weekday = formatDate(day.date, 'weekday');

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
						label: formatDateTitle(item.date, 'weekday'),
					}))}
					value={String(dayIndex)}
					ariaLabel="Dag"
					onValueChange={(index) => onDayIndexChange(Number(index))}
				/>
			)}

			<Alert {...buildRosterNotice(edition, contactName)} />

			{(isOpen || !saved.canCome) && (
				<Switch
					label={`Ik kan op ${weekday}`}
					description={current.canCome ? 'Uit: je staat die dag niet in het rooster' : `${capitalize(contactName)} ziet in Staff dat je ${weekday} niet kunt`}
					checked={current.canCome}
					onCheckedChange={(canCome) => onDraftChange({
						canCome,
						blockIds: canCome ? current.blockIds : new Set(),
					})}
				/>
			)}

			{!current.canCome && <p className="body is-small">Kun je toch? Zet hem weer aan en kies je blokken.</p>}

			{current.canCome && (
				<DayCalendar
					{...buildRosterCalendar(edition, day, 'blocks', {
						now: new Date(),
						hasProgramme: true,
						contactName,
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

// What the page can do, for its buttons.
type OwnBlocksSteps = {
	// Whether the viewer changed the day since it was saved.
	hasChanged: boolean;
	// Whether there is an "Opslaan": while the roster is open, and after that once something changed.
	canSave: boolean;
	isSaving: boolean;
	isRemovingRequest: boolean;
	onSave: () => void;
	onAsk: () => void;
	onRemoveRequest: (requestId: number) => void;
};

// What the viewer does with their request once the roster is fixed: "Vraag intrekken" while it waits, and "Oké, ik blijf"
// under an answer that asks them to stay. Undefined when there is neither.
const buildRequestAction = (edition: LoadedConEdition, { isRemovingRequest, onRemoveRequest }: OwnBlocksSteps): ButtonProps | undefined => {
	const ownRequest = findOwnRequest(edition);
	const answer = edition.ownAnswers[0];

	if (edition.phase === 'open') {
		return undefined;
	}

	if (ownRequest) {
		return {
			value: 'Vraag intrekken',
			variant: 'outline',
			isPending: isRemovingRequest,
			onClick: () => onRemoveRequest(ownRequest.id),
		};
	}

	return answer && {
		value: answer.status === 'kept' ? 'Oké, ik blijf' : 'Oké',
		isPending: isRemovingRequest,
		onClick: () => onRemoveRequest(answer.id),
	};
};

// The header's buttons for the day: once the roster is fixed "Ik kan toch niet" while there are blocks to ask out of,
// and below the desktop width, where the panel beside the day does not show, also its buttons: the one for the request,
// and "Opslaan" with the hours ticked while the roster is open or something changed.
const buildOwnBlocksActions = (edition: LoadedConEdition, day: ConEditionDay, current: OwnShiftDraft, steps: OwnBlocksSteps): HeaderAction[] => {
	const hours = formatDraftHours(day, current);
	const requestAction = buildRequestAction(edition, steps);
	const canAsk = findOwnStretches(edition).some((stretch) => !stretch.isAsked);
	const actions: HeaderAction[] = [];

	if (edition.phase !== 'open' && canAsk) {
		actions.push({
			value: 'Ik kan toch niet',
			variant: 'outline',
			onClick: steps.onAsk,
		});
	}

	if (requestAction) {
		actions.push({
			...requestAction,
			isMobileOnly: true,
		});
	}

	if (steps.canSave) {
		actions.push({
			value: current.canCome && hours ? `Opslaan · ${hours}` : 'Opslaan',
			disabled: !steps.hasChanged,
			isPending: steps.isSaving,
			isMobileOnly: true,
			onClick: steps.onSave,
		});
	}

	return actions;
};

type OwnBlocksPanelProps = {
	// The con, with the viewer on its staff.
	edition: LoadedConEdition;
	// The day shown.
	day: ConEditionDay;
	// The day as the viewer has it now.
	current: OwnShiftDraft;
	// What its buttons do.
	steps: OwnBlocksSteps;
};

// Beside the day on a computer: the viewer's request while it waits, else the blocks they have on this day, also the
// ones ticked but not saved yet; with the button for the request and "Opslaan".
const OwnBlocksPanel = ({
	edition,
	day,
	current,
	steps,
}: OwnBlocksPanelProps) => {
	const request = findOwnRequest(edition);
	const blocks = day.blocks.filter((block) => current.blockIds.has(block.id));
	const ownId = edition.ownStaffId ?? -1;
	const weekday = formatDate(day.date, 'weekday');
	const hours = formatDraftHours(day, current);
	const buttons = {
		action: buildRequestAction(edition, steps),
		confirmLabel: steps.canSave ? 'Opslaan' : undefined,
		isConfirmDisabled: !steps.hasChanged,
		isConfirmPending: steps.isSaving,
		onConfirm: steps.onSave,
	};

	if (request) {
		return (
			<SidePanel
				{...buttons}
				title="Je vraag"
				text={capitalize(formatRequestTime(request))}
				tag={{
					value: `Bij ${findContactName(edition)}`,
					tone: 'open',
				}}
			>
				{request.reason && <Quote text={request.reason} />}
				<p className="body is-small own-blocks-note">Tot er een antwoord is, sta je erop. Je krijgt een melding.</p>
			</SidePanel>
		);
	}

	return (
		<SidePanel
			{...buttons}
			title="Jouw blokken"
			text={steps.hasChanged ? 'Nog niet opgeslagen' : capitalize(weekday)}
			tag={buildRosterPhaseTag(edition)}
		>
			{blocks.length > 0 && (
				<ul>
					{blocks.map((block) => {
						const others = block.staffIds.filter((staffId) => staffId !== ownId).length;

						return (
							<ListItem
								key={block.id}
								title={formatTimeSpan(block.startsAt, block.endsAt)}
								sub={others === 0 ? 'Alleen jij' : `${others + 1} op de stand`}
							/>
						);
					})}
				</ul>
			)}
			<p className="body is-small own-blocks-note">{hours ? `${hours}.` : `Nog geen blok op ${weekday}.`}</p>
		</SidePanel>
	);
};

// What the viewer passed on, as the form holds it; a day they said nothing about starts as the whole day.
const buildAvailabilityDraft = (edition: LoadedConEdition): AvailabilityDraft => {
	const ownId = edition.ownStaffId ?? -1;

	return {
		days: edition.days.map((day) => {
			const key = `${ownId}:${day.id}`;
			const part = edition.dayParts.get(key);
			let presence: DayPresence = part ? 'part' : 'whole';

			if (edition.canCome.get(key) === false) {
				presence = 'none';
			}

			return {
				dayId: day.id,
				presence,
				part: part ?? {
					from: day.opensAt,
					until: day.closesAt,
				},
			};
		}),
		note: edition.passedNotes.get(ownId) ?? '',
	};
};

type PassedCardProps = {
	// The con, with what the viewer passed on.
	edition: LoadedConEdition;
	// Who reads the line.
	contactName: string;
};

// "Wanneer je kunt": what the viewer passed on, per day, with their line, and until when they can change it. A day the
// con got later has no answer yet.
const PassedCard = ({
	edition,
	contactName,
}: PassedCardProps) => {
	const { settings, phase, days, canCome, ownStaffId } = edition;
	const draft = buildAvailabilityDraft(edition);
	const words: Record<DayPresence, string> = {
		whole: 'De hele dag',
		part: '',
		none: 'Kan niet',
	};
	return (
		<div className="own-blocks-passed">
			<Card
				variant="filled"
				title="Wanneer je kunt"
			>
				<FactList
					variant="label-column"
					items={[
						...days.map((day, index) => {
							const { presence = 'whole', part } = draft.days[index] ?? {};
							const answer = presence === 'part' && part ? `${formatTimeOfDay(part.from)} – ${formatTimeOfDay(part.until)}` : words[presence];

							return {
								label: formatDateTitle(day.date, 'weekday'),
								value: canCome.has(`${ownStaffId}:${day.id}`) ? answer : 'Nog niets',
							};
						}),
						...(draft.note
							? [{
								label: `Voor ${contactName}`,
								value: draft.note,
							}]
							: []),
					]}
				/>
			</Card>
			<p className="body is-small own-blocks-note">
				{phase === 'passing' ? `Aanpassen kan ${formatSignupDeadline(settings)}.` : 'Aanpassen kan niet meer: het rooster wordt ingedeeld.'}
			</p>
		</div>
	);
};

type AvailabilityPartProps = {
	// The con, with the viewer on its staff.
	edition: LoadedConEdition;
	// The form while it is filled in. Defaults to none: what was passed on shows, or that it is too late.
	draft?: AvailabilityDraft;
	// Who deals out the roster.
	contactName: string;
	// Called with the form after every change.
	onDraftChange: (draft: AvailabilityDraft) => void;
};

// The page while the event team fills the roster: the notice, and the form or what was passed on.
const AvailabilityPart = ({
	edition,
	draft,
	contactName,
	onDraftChange,
}: AvailabilityPartProps) => (
	<div className="own-blocks-stack is-narrow">
		<Alert {...buildRosterNotice(edition, contactName)} />
		{draft && (
			<AvailabilityForm
				days={edition.days}
				value={draft}
				contactName={contactName}
				onValueChange={onDraftChange}
			/>
		)}
		{!draft && edition.passedNotes.has(edition.ownStaffId ?? -1) && (
			<PassedCard
				edition={edition}
				contactName={contactName}
			/>
		)}
	</div>
);

/**
 * OwnBlocksPage is "Evenementen › Mijn blokken", at /dashboard/evenementen/mijn-blokken/?id=…, for someone on a con's
 * staff: per day, can you come, and which blocks. While the roster is open you choose and change freely (a full block
 * cannot be picked); once it is fixed you can only fill a gap, and getting out is a request ("Ik kan toch niet"), which
 * you can take back until it is answered. On a con whose event team deals out the roster you pass on when you can
 * instead, and see your blocks once the roster is sent.
 *
 * The event team decides a request "Ik kan toch niet". The database checks every choice again (`choose_blocks`,
 * `request_withdrawal`), so the rules on this page only shape the screen.
 */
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
	const passAvailability = usePassAvailability();
	const removeRequest = useRemoveRequest();
	// The day picked on the switch. Undefined until then: the page opens on the day its notice is about.
	const [pickedDayIndex, setPickedDayIndex] = useState<number>();
	const [draft, setDraft] = useState<OwnShiftDraft>();
	const [isAskOpen, setIsAskOpen] = useState(false);
	// What the viewer fills in on a con whose event team deals out the roster. Undefined until they change something, or
	// press "Aanpassen" on what they passed on.
	const [availability, setAvailability] = useState<AvailabilityDraft>();
	const edition = ownBlocks.data ?? undefined;
	const dayIndex = pickedDayIndex ?? (edition ? findFirstDayIndex(edition) : 0);
	const day = edition?.days[dayIndex];
	const saved = edition && day ? buildShiftDraft(edition, day) : undefined;
	const current = draft ?? saved;
	const eventName = edition?.loaded.event.name;
	const isDealtOut = edition !== undefined && isRosterHidden(edition.settings);
	const hasPassed = edition?.ownStaffId !== undefined && edition.passedNotes.has(edition.ownStaffId);
	const canPass = edition?.phase === 'passing' && day !== undefined;
	// The form stands open until something is passed on, and goes once the deadline is there.
	const shownAvailability = canPass ? availability ?? (hasPassed ? undefined : buildAvailabilityDraft(edition)) : undefined;
	// The line under the title: the con, and once it has days how long its blocks are.
	let factText = eventName;

	if (edition && eventName && day) {
		factText = `${eventName} · blokken van ${formatHours(edition.settings.block_minutes)}`;
	}

	const handlePass = () => {
		if (!edition || !shownAvailability) {
			return;
		}

		passAvailability.mutate({
			eventId: edition.loaded.event.id,
			days: shownAvailability.days.map(({ dayId, presence, part }) => ({
				dayId,
				canCome: presence !== 'none',
				part: presence === 'part' ? part : undefined,
			})),
			note: shownAvailability.note,
		}, { onSuccess: () => setAvailability(undefined) });
	};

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

	const hasChanged = current !== undefined && saved !== undefined && isShiftDraftChanged(current, saved);
	const steps: OwnBlocksSteps = {
		hasChanged,
		canSave: edition?.phase === 'open' || hasChanged,
		isSaving: chooseBlocks.isPending,
		isRemovingRequest: removeRequest.isPending,
		onSave: handleSave,
		onAsk: () => setIsAskOpen(true),
		onRemoveRequest: (requestId) => removeRequest.mutate(requestId),
	};
	let actions: HeaderAction[] = [];

	if (edition && shownAvailability) {
		actions = [{
			value: 'Doorgeven',
			isPending: passAvailability.isPending,
			onClick: handlePass,
		}];
	} else if (canPass) {
		actions = [{
			value: 'Aanpassen',
			variant: 'outline',
			onClick: () => setAvailability(buildAvailabilityDraft(edition)),
		}];
	} else if (edition && !isDealtOut && day && current && saved) {
		actions = buildOwnBlocksActions(edition, day, current, steps);
	}

	return (
		<div className="own-blocks">
			<DashboardPage
				title="Mijn blokken"
				facts={factText ? [{ text: factText }] : []}
				isOwn
				query={ownBlocks}
				failedText="Je blokken zijn niet geladen."
				actions={actions}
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
						{current && saved && isDealtOut && (
							<AvailabilityPart
								edition={loadedEdition}
								draft={shownAvailability}
								contactName={findContactName(loadedEdition)}
								onDraftChange={setAvailability}
							/>
						)}
						{day && current && saved && !isDealtOut && (
							<Columns>
								<Column
									span={{
										default: 12,
										desktop: 8,
									}}
								>
									<OwnBlocksDay
										edition={loadedEdition}
										dayIndex={dayIndex}
										onDayIndexChange={(index) => {
											setPickedDayIndex(index);
											setDraft(undefined);
										}}
										current={current}
										saved={saved}
										onDraftChange={setDraft}
									/>
								</Column>
								<Column
									span={{
										default: 12,
										desktop: 4,
									}}
									className="own-blocks-side"
								>
									<OwnBlocksPanel
										edition={loadedEdition}
										day={day}
										current={current}
										steps={steps}
									/>
								</Column>
							</Columns>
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
