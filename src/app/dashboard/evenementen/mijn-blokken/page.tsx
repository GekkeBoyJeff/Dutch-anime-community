'use client';

// 'use client' makes this page also run in the browser: it reads ?id= and loads the con there.

import { useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { buildRosterUrl, conventionQuery, countShortBy, buildStaffDay, formatTimeSpan, formatWeekday } from '@/lib/loadConvention';
import type { ConventionBlock, ConventionDay, LoadedConvention } from '@/lib/loadConvention';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import Modal from '@/materials/components/Modal/Modal';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import Roster from '@/materials/dashboard/Roster/Roster';
import type { RosterPerson } from '@/materials/dashboard/Roster/Roster';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import Field from '@/materials/forms/Field/Field';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import Switch from '@/materials/forms/Switch/Switch';
import TextInput from '@/materials/forms/TextInput/TextInput';

import { useChooseBlocks } from './_data/useChooseBlocks';
import { useRequestWithdrawal } from './_data/useRequestWithdrawal';

import '../events.scss';
import './my-blocks.scss';

// "Evenementen › Mijn blokken", at /dashboard/evenementen/mijn-blokken/?id=…, for someone on a con's staff: per day,
// can you come, and which blocks. While the roster is open you choose and change freely (a full block cannot be
// picked); once it is fixed you can only fill a gap, and getting out is a request ("Ik kan toch niet").

// What the viewer is choosing for one day before saving.
type ShiftDraft = {
	canCome: boolean;
	blockIds: Set<number>;
};

// A stretch of the viewer's own blocks on one day, that they can ask to get out of.
type BlockStretch = {
	key: string;
	label: string;
	description: string;
	blockIds: number[];
	isAsked: boolean;
};

const DEADLINE_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	weekday: 'long',
	day: 'numeric',
	month: 'long',
	hour: '2-digit',
	minute: '2-digit',
	timeZone: 'Europe/Amsterdam',
});

// What the viewer has chosen on a day so far: from the roster, until they change it.
const buildShiftDraft = (convention: LoadedConvention, day: ConventionDay): ShiftDraft => {
	const ownId = convention.ownStaffId ?? -1;
	const blockIds = new Set(day.blocks.filter((block) => block.staffIds.includes(ownId)).map((block) => block.id));

	return {
		canCome: convention.canCome.get(`${ownId}:${day.id}`) ?? true,
		blockIds,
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

// The event team decides a request "Ik kan toch niet". The database checks every choice again (choose_blocks,
// request_withdrawal), so the rules on this page only shape the screen.
const MyBlocksPage = () => {
	const router = useRouter();
	const searchParams = useSearchParams();
	const eventId = Number(searchParams.get('id'));
	const { own } = useDashboard();
	const myBlocks = useQuery({
		...conventionQuery(eventId, own.id),
		// "Mijn blokken" is for the con's staff: for anyone else the con counts as missing.
		select: (convention) => (convention?.ownStaffId === undefined ? null : convention),
	});
	const chooseBlocks = useChooseBlocks();
	const requestWithdrawal = useRequestWithdrawal();
	const [dayIndex, setDayIndex] = useState(0);
	const [draft, setDraft] = useState<ShiftDraft>();
	const [isAskOpen, setIsAskOpen] = useState(false);
	const [askedStretch, setAskedStretch] = useState<string>();
	const [reason, setReason] = useState('');
	const eventName = myBlocks.data?.loaded.event.name;
	const blockMinutes = myBlocks.data?.settings.block_minutes ?? 0;
	const hasDay = myBlocks.data?.days[dayIndex] !== undefined;
	// The line under the title: the con, and once it has days how long its blocks are.
	let factText = eventName;

	if (eventName && hasDay) {
		factText = `${eventName} · blokken van ${new Intl.NumberFormat('nl-NL').format(blockMinutes / 60)} uur`;
	}

	return (
		<DashboardPage
			title="Mijn blokken"
			facts={factText ? [{ text: factText }] : []}
			isOwn
			query={myBlocks}
			failedText="Je blokken zijn niet geladen."
			missing={{
				title: 'Je staat niet in de staff van deze con',
				text: 'Wil je helpen op de stand? Vraag het de event manager.',
				action: {
					value: 'Naar het overzicht',
					url: '/dashboard/evenementen/',
				},
			}}
		>
			{(convention) => {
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
				let hasChanged = current.canCome !== saved.canCome || current.blockIds.size !== saved.blockIds.size;

				for (const blockId of current.blockIds) {
					if (!saved.blockIds.has(blockId)) {
						hasChanged = true;
					}
				}

				// Whether a block can be ticked or unticked now. A block that started is fixed for everyone. Open: any
				// block that is not full, and leaving your own. Fixed: only joining a gap; your own blocks are locked
				// (leaving is a request).
				const canToggle = (block: ConventionBlock): boolean => {
					const isMine = saved.blockIds.has(block.id);

					if (block.hasStarted || !current.canCome) {
						return false;
					}

					if (isOpen) {
						return isMine || block.staffIds.length < settings.max_per_block;
					}

					return !isMine && countShortBy(block, settings) > 0;
				};

				const handleToggle = (block: ConventionBlock, checked: boolean) => {
					const blockIds = new Set(current.blockIds);

					if (checked) {
						blockIds.add(block.id);
					} else {
						blockIds.delete(block.id);
					}

					setDraft({
						...current,
						blockIds,
					});
				};

				let minutes = 0;

				for (const block of day.blocks) {
					if (current.blockIds.has(block.id)) {
						minutes += (block.endsAt.getTime() - block.startsAt.getTime()) / 60000;
					}
				}

				const hours = new Intl.NumberFormat('nl-NL').format(minutes / 60);
				const saveLabel = current.canCome && minutes > 0 ? `Opslaan · ${hours} uur op ${weekday}` : 'Opslaan';

				const handleSave = () => chooseBlocks.mutate({
					day,
					canCome: current.canCome,
					blockIds: current.blockIds,
					contactName,
				}, {
					onSuccess: () => {
						if (current.canCome) {
							router.push(buildRosterUrl(loaded.event.id));
							return;
						}

						setDraft(undefined);
					},
					onError: () => setDraft(undefined),
				});

				const stretches = findOwnStretches(convention);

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
							setIsAskOpen(false);
							setReason('');
							setAskedStretch(undefined);
							setDraft(undefined);
						},
					});
				};

				const rosterDay = {
					title: '',
					label: formatWeekday(day),
					blocks: day.blocks.map((block) => {
						const isChosen = current.blockIds.has(block.id);
						const otherIds = block.staffIds.filter((staffId) => staffId !== ownId);
						const others = otherIds
							.map((staffId) => staff.find((person) => person.id === staffId))
							.filter((person) => person !== undefined);
						const ownChip = staff.find((person) => person.id === ownId);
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
							onCheckedChange: isToggleable ? (checked: boolean) => handleToggle(block, checked) : undefined,
						};
					}),
				};

				return (
					<>
						<div className="my-blocks-stack">
							{days.length > 1 && (
								<SegmentedControl
									items={days.map((item, index) => ({
										value: String(index),
										label: formatWeekday(item),
									}))}
									value={String(dayIndex)}
									ariaLabel="Dag"
									onValueChange={(index) => {
										setDayIndex(Number(index));
										setDraft(undefined);
									}}
								/>
							)}

							{isOpen && (
								<div className="con-notice is-open">
									<Icon name="clock" />
									<p className="body is-small con-notice-text">
										<strong className="con-notice-title">{settings.signup_closes_at ? `Inschrijven kan tot ${DEADLINE_FORMAT.format(new Date(settings.signup_closes_at))}` : 'Inschrijven kan tot de con begint'}</strong>
										Kies blokken van 2 uur. Tot dan wijzig je ze zelf; daarna staat het rooster vast.
									</p>
								</div>
							)}
							{!isOpen && (
								<div className="con-notice">
									<Icon name="lock" />
									<p className="body is-small con-notice-text">
										<strong className="con-notice-title">Het rooster staat vast</strong>
										{`Een gat vullen kan nog. Eruit? Dat vraag je ${contactName}.`}
									</p>
								</div>
							)}

							<Card variant="outline">
								<Switch
									label={`Ik kan op ${weekday}`}
									description={current.canCome ? 'Uit: je staat die dag niet in het rooster' : `${contactName} ziet in Staff dat je ${weekday} niet kunt`}
									checked={current.canCome}
									disabled={!isOpen && ownBlocksSaved.length > 0}
									onCheckedChange={(canCome) => setDraft({
										canCome,
										blockIds: canCome ? current.blockIds : new Set(),
									})}
								/>
							</Card>

							{!current.canCome && <p className="body is-small">Kun je toch? Zet hem weer aan en kies je blokken.</p>}

							{current.canCome && <Roster items={[rosterDay]} />}

							<div className="my-blocks-actions">
								{(isOpen || hasChanged) && (
									<Button
										value={saveLabel}
										disabled={chooseBlocks.isPending || !hasChanged}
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

						<Modal
							open={isAskOpen}
							onOpenChange={setIsAskOpen}
							title="Toch niet kunnen?"
							text={`${contactName} krijgt het te zien. Tot het geregeld is, sta je erop.`}
							confirmLabel="Versturen"
							isConfirmDisabled={!askedStretch || requestWithdrawal.isPending}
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
					</>
				);
			}}
		</DashboardPage>
	);
};

// useSearchParams needs a Suspense boundary in a static export: the page is built without an address, and reads ?id=
// in the browser.
const MyBlocksPageWithSearchParams = () => (
	<div className="my-blocks">
		<Suspense>
			<MyBlocksPage />
		</Suspense>
	</div>
);

export default MyBlocksPageWithSearchParams;
