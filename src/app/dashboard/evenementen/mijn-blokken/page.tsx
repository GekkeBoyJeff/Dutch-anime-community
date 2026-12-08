'use client';

// 'use client' makes this page also run in the browser: it reads ?id= and loads the con there.

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { loadConvention, buildRosterUrl, countShortBy, buildStaffDay, formatTimeSpan, formatWeekday } from '@/lib/loadConvention';
import type { ConventionBlock, ConventionDay, LoadedConvention } from '@/lib/loadConvention';
import { getSupabase } from '@/lib/supabase';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import Modal from '@/materials/components/Modal/Modal';
import { notify } from '@/materials/components/Notification/Notification';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import Roster from '@/materials/dashboard/Roster/Roster';
import type { RosterPerson } from '@/materials/dashboard/Roster/Roster';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import Field from '@/materials/forms/Field/Field';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import Switch from '@/materials/forms/Switch/Switch';
import TextInput from '@/materials/forms/TextInput/TextInput';

import '../evenementen.scss';
import './mijn-blokken.scss';

// "Evenementen › Mijn blokken", at /dashboard/evenementen/mijn-blokken/?id=…, for someone on a con's staff: per day,
// can you come, and which blocks. While the roster is open you choose and change freely (a full block cannot be
// picked); once it is fixed you can only fill a gap, and getting out is a request ("Ik kan toch niet").

// What the page has: loading, a con with the viewer on its staff, a con without them, or a failure.
type PageState =
	| { status: 'loading' }
	| { status: 'missing' }
	| { status: 'failed' }
	| { status: 'ready'; convention: LoadedConvention };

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
	const pathname = usePathname();
	const router = useRouter();
	const searchParams = useSearchParams();
	const eventId = Number(searchParams.get('id'));
	const { modules, ownModule } = useDashboard();
	const [state, setState] = useState<PageState>({ status: 'loading' });
	const [dayIndex, setDayIndex] = useState(0);
	const [draft, setDraft] = useState<ShiftDraft>();
	const [isSaving, setIsSaving] = useState(false);
	const [isAskOpen, setIsAskOpen] = useState(false);
	const [askedStretch, setAskedStretch] = useState<string>();
	const [reason, setReason] = useState('');

	const showConvention = useCallback(() => {
		loadConvention(eventId)
			.then((convention) => {
				if (!convention || convention.ownStaffId === undefined) {
					setState({ status: 'missing' });
					return;
				}

				setState({
					status: 'ready',
					convention,
				});
				setDraft(undefined);
			})
			.catch(() => setState({ status: 'failed' }));
	}, [eventId]);

	useEffect(() => {
		showConvention();
	}, [showConvention]);

	if (state.status !== 'ready') {
		return (
			<>
				<DashboardHeader
					modules={modules}
					ownModule={ownModule}
					currentPath={`${pathname}?id=${eventId}`}
					title="Mijn blokken"
					isOwn
				/>
				{state.status === 'failed' && (
					<InlineError
						text="Je blokken zijn niet geladen."
						onRetry={showConvention}
					/>
				)}
				{state.status === 'missing' && (
					<EmptyState
						amelia="peeking"
						title="Je staat niet in de staff van deze con"
						text="Wil je helpen op de stand? Vraag het de event manager."
						action={{
							value: 'Naar het overzicht',
							url: '/dashboard/evenementen/',
						}}
					/>
				)}
			</>
		);
	}

	const { convention } = state;
	const { loaded, settings, days, phase, staff } = convention;
	const day = days[dayIndex];
	const ownId = convention.ownStaffId ?? -1;
	const isOpen = phase === 'open';
	const contactName = staff.find((person) => person.memberId === loaded.event.created_by)?.name ?? 'het event-team';

	if (!day) {
		return (
			<>
				<DashboardHeader
					modules={modules}
					ownModule={ownModule}
					currentPath={`${pathname}?id=${eventId}`}
					title="Mijn blokken"
					facts={[{ text: loaded.event.name }]}
					isOwn
				/>
				<EmptyState
					amelia="peeking"
					title="Nog geen dagen"
					text="De event manager zet de dagen en de blokken klaar. Je krijgt een melding."
				/>
			</>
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

	// Whether a block can be ticked or unticked now. A block that started is fixed for everyone. Open: any block that
	// is not full, and leaving your own. Fixed: only joining a gap; your own blocks are locked (leaving is a request).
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

	const handleSave = async () => {
		setIsSaving(true);

		const { error } = await getSupabase().rpc('choose_blocks', {
			target_day: day.id,
			can_come: current.canCome,
			chosen_blocks: current.canCome ? [...current.blockIds] : [],
		});

		setIsSaving(false);

		if (error) {
			notify({
				title: 'Opslaan lukte niet. Misschien is een blok net vol of staat het rooster vast.',
				type: 'error',
			});
			showConvention();
			return;
		}

		if (!current.canCome) {
			notify({ title: `Opgeslagen. ${contactName} ziet in Staff dat je ${weekday} niet kunt.` });
			showConvention();
			return;
		}

		const chosen = day.blocks.filter((block) => current.blockIds.has(block.id));
		const first = chosen[0];
		const last = chosen.at(-1);

		notify({
			title: first && last ? `Je staat ${weekday} ${formatTimeSpan(first.startsAt, last.endsAt)} op de stand.` : 'Opgeslagen.',
		});
		router.push(buildRosterUrl(loaded.event.id));
	};

	const stretches = findOwnStretches(convention);

	const handleAsk = async () => {
		const stretch = stretches.find((item) => item.key === askedStretch);

		if (!stretch) {
			return;
		}

		const { error } = await getSupabase().rpc('request_withdrawal', {
			chosen_blocks: stretch.blockIds,
			reason: reason.trim() || undefined,
		});

		setIsAskOpen(false);

		if (error) {
			notify({
				title: 'Versturen lukte niet. Probeer het opnieuw.',
				type: 'error',
			});
			return;
		}

		setReason('');
		setAskedStretch(undefined);
		notify({ title: `Verstuurd. ${contactName} beslist; tot dan sta je erop.` });
		showConvention();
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
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={`${pathname}?id=${eventId}`}
				title="Mijn blokken"
				facts={[{ text: `${loaded.event.name} · blokken van ${new Intl.NumberFormat('nl-NL').format(settings.block_minutes / 60)} uur` }]}
				isOwn
			/>

			<div className="mijn-blokken-stack">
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

				<div className="mijn-blokken-actions">
					{(isOpen || hasChanged) && (
						<Button
							value={saveLabel}
							isWide
							disabled={isSaving || !hasChanged}
							onClick={handleSave}
						/>
					)}
					{!isOpen && hasOwnFutureBlocks && (
						<Button
							variant="outline"
							value="Ik kan toch niet"
							isWide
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
				isConfirmDisabled={!askedStretch}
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
};

// useSearchParams needs a Suspense boundary in a static export: the page is built without an address, and reads ?id=
// in the browser.
const MyBlocksPageWithSearchParams = () => (
	<div className="mijn-blokken">
		<Suspense>
			<MyBlocksPage />
		</Suspense>
	</div>
);

export default MyBlocksPageWithSearchParams;
