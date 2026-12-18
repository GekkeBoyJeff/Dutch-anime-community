// ProgrammeCard is the programme of an event: per part its time, what happens, a line under it and who hosts it; for a
// con under a heading per day, with the parts that are for the staff only. Members read it on the event's page; the
// event team adds parts with a host from the community, changes, moves and removes them.

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import type { ConEditionDay } from '@/data/events/conEdition';
import { useMoveProgrammeItem, useRemoveProgrammeItem, useSaveProgrammeItem } from '@/data/events/programme';
import { hostSearchQuery } from '@/data/members/memberSearches';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { animateListRows } from '@/lib/animateListRows';
import { cleanSearch, MIN_SEARCH_LENGTH } from '@/lib/cleanSearch';
import { formatDayTitle, formatTimeOfDay } from '@/lib/formatDates';
import ListItem from '@/materials/basics/ListItem/ListItem';
import Card from '@/materials/components/Card/Card';
import InlineError from '@/materials/components/InlineError/InlineError';
import Menu from '@/materials/components/Menu/Menu';
import Modal from '@/materials/components/Modal/Modal';
import Checkbox from '@/materials/forms/Checkbox/Checkbox';
import Field from '@/materials/forms/Field/Field';
import FieldRow from '@/materials/forms/FieldRow/FieldRow';
import Select from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { Tables } from '@/types/database.types';

// A member who can host a part: their id and name.
type ProgrammeHost = {
	// The member's id.
	id: number;
	// Their name as the dashboard shows it.
	name: string;
};

// What the dialog holds while a part is added or changed.
type ProgrammeDraft = {
	// The part being changed; undefined for a new part.
	id?: number;
	// The start time as the time field writes it ("14:30").
	time: string;
	// How long it takes in minutes, as text, or empty when not filled in.
	duration: string;
	// What happens.
	title: string;
	// Where, or what comes with it; may be empty.
	note: string;
	// The day of a con it is on; empty for another event, and for a part that is on every day.
	day: string;
	// Whether only the con's staff and the event team see it.
	isStaffOnly: boolean;
	// Who hosts it. Defaults to none.
	host?: ProgrammeHost;
};

export type ProgrammeCardProps = {
	// The event the programme belongs to.
	eventId: number;
	// The parts, in the order they happen.
	items: Tables<'programme_items'>[];
	// The days of a con, each with its own part of the programme. Defaults to none: an event that is no con.
	days?: ConEditionDay[];
	// The names of the hosts, by member id (from event_people).
	hostNames: Map<number, string>;
	// Shows "Onderdeel toevoegen" and the ⋯ menu on each part. Defaults to false: the programme as visitors read it.
	isEditable?: boolean;
};

const DURATIONS = [
	{
		value: '',
		label: 'Niet ingevuld',
	},
	{
		value: '30',
		label: 'Een half uur',
	},
	{
		value: '60',
		label: '1 uur',
	},
	{
		value: '90',
		label: '1,5 uur',
	},
	{
		value: '120',
		label: '2 uur',
	},
	{
		value: '180',
		label: '3 uur',
	},
];

const EMPTY_DRAFT: ProgrammeDraft = {
	time: '',
	duration: '60',
	title: '',
	note: '',
	day: '',
	isStaffOnly: false,
};

// What a part without a day says in the list and in the form: it is on every day of the con.
const EVERY_DAY = 'Elke dag';

// The parts under one heading: a day of a con, or every part of another event, which has no heading.
type ProgrammeGroup = {
	label?: string;
	items: Tables<'programme_items'>[];
};

// The programme of a con per day, with the parts that are on every day first; of another event as one group. A day
// without parts is left out.
const groupByDay = (items: Tables<'programme_items'>[], days: ConEditionDay[]): ProgrammeGroup[] => {
	if (days.length === 0) {
		return [{ items }];
	}

	const groups: ProgrammeGroup[] = [
		{
			label: EVERY_DAY,
			items: items.filter((item) => item.day === null),
		},
		...days.map((day) => ({
			label: formatDayTitle(day),
			items: items.filter((item) => item.day === day.day),
		})),
	];

	return groups.filter((group) => group.items.length > 0);
};

// A saved part as the dialog holds it, with its host when their name is known.
const toProgrammeDraft = (item: Tables<'programme_items'>, hostNames: Map<number, string>): ProgrammeDraft => {
	const hostName = item.host_member_id ? hostNames.get(item.host_member_id) : undefined;

	return {
		id: item.id,
		time: item.starts_at.slice(0, 5),
		duration: item.duration_minutes ? String(item.duration_minutes) : '',
		title: item.title,
		note: item.note ?? '',
		day: item.day ?? '',
		isStaffOnly: item.is_staff_only,
		host: item.host_member_id && hostName
			? {
				id: item.host_member_id,
				name: hostName,
			}
			: undefined,
	};
};

type ProgrammeListProps = {
	// The parts of one group, in the order they happen.
	items: Tables<'programme_items'>[];
	// The names of the hosts, by member id.
	hostNames: Map<number, string>;
	// Shows the ⋯ menu on each part.
	isEditable: boolean;
	// Called by "Aanpassen" with the part.
	onEdit: (item: Tables<'programme_items'>) => void;
	// Called by "Eerder" and "Later" with the part and the neighbour it swaps places with.
	onMove: (item: Tables<'programme_items'>, other: Tables<'programme_items'>) => void;
	// Called by "Verwijderen" with the part.
	onRemove: (item: Tables<'programme_items'>) => void;
};

// The parts as rows: the time, what happens and the line under it, and for the event team the ⋯ menu.
const ProgrammeList = ({
	items,
	hostNames,
	isEditable,
	onEdit,
	onMove,
	onRemove,
}: ProgrammeListProps) => (
	<ul
		ref={animateListRows}
		className="programme-card-list"
	>
		{items.map((item, index) => {
			const host = item.host_member_id ? hostNames.get(item.host_member_id) : undefined;
			const sub = [item.note, item.is_staff_only && 'alleen de staff', host && `Host: ${host}`].filter(Boolean).join(' · ');
			const previous = items[index - 1];
			const next = items[index + 1];

			return (
				<li
					key={item.id}
					className="programme-card-row"
				>
					<span className="programme-card-time">{formatTimeOfDay(item.starts_at)}</span>
					<span className="programme-card-text">
						<span className="programme-card-title">{item.title}</span>
						{sub && <span className="programme-card-sub">{sub}</span>}
					</span>
					{isEditable && (
						<Menu
							triggerLabel={`Acties voor ${item.title}`}
							items={[
								{
									label: 'Aanpassen',
									icon: 'edit',
									onClick: () => onEdit(item),
								},
								{
									label: 'Eerder',
									icon: 'arrow-up',
									disabled: !previous,
									onClick: () => previous && onMove(item, previous),
								},
								{
									label: 'Later',
									icon: 'arrow-down',
									disabled: !next,
									onClick: () => next && onMove(item, next),
								},
								{
									label: 'Verwijderen',
									icon: 'trash',
									isDanger: true,
									onClick: () => onRemove(item),
								},
							]}
						/>
					)}
				</li>
			);
		})}
	</ul>
);

type ProgrammeItemDialogProps = {
	// The part being added or changed; undefined while the dialog is closed.
	draft?: ProgrammeDraft;
	// The days of a con to choose from. Empty for another event, whose parts have no day.
	days: ConEditionDay[];
	// What was typed as the host, before one is picked.
	hostQuery: string;
	// Whether the part is being saved: the button shows a spinner then.
	isPending: boolean;
	// Called with the part after every change.
	onDraftChange: (draft: ProgrammeDraft) => void;
	// Called with what is typed as the host.
	onHostQueryChange: (hostQuery: string) => void;
	// Called when the dialog closes without saving.
	onClose: () => void;
	// Called by "Toevoegen" or "Opslaan"; the card saves.
	onConfirm: () => void;
};

// "Onderdeel toevoegen" and "Onderdeel aanpassen": the time, how long, what, a line, and a host found by name.
const ProgrammeItemDialog = ({
	draft,
	days,
	hostQuery,
	isPending,
	onDraftChange,
	onHostQueryChange,
	onClose,
	onConfirm,
}: ProgrammeItemDialogProps) => {
	// What was typed as the host, once typing pauses: the search the hosts are loaded for.
	const hostSearch = useDebouncedValue(hostQuery, 250);
	const hosts = useQuery(hostSearchQuery(hostSearch));
	const hostResults = hosts.data ?? [];

	return (
		<Modal
			open={draft !== undefined}
			onClose={onClose}
			title={draft?.id ? 'Onderdeel aanpassen' : 'Onderdeel toevoegen'}
			text="Het staat op de pagina van het evenement, op volgorde van tijd."
			confirmLabel={draft?.id ? 'Opslaan' : 'Toevoegen'}
			isConfirmPending={isPending}
			onConfirm={onConfirm}
		>
			{draft && (
				<>
					{days.length > 0 && (
						<Field label="Dag">
							<Select
								items={[
									...days.map((day) => ({
										value: day.day,
										label: formatDayTitle(day),
									})),
									{
										value: '',
										label: EVERY_DAY,
									},
								]}
								value={draft.day}
								onValueChange={(day) => onDraftChange({
									...draft,
									day: day ?? '',
								})}
							/>
						</Field>
					)}
					<FieldRow>
						<Field label="Tijd">
							<TextInput
								type="time"
								icon="clock"
								required
								value={draft.time}
								onChange={(change) => onDraftChange({
									...draft,
									time: change.target.value,
								})}
							/>
						</Field>
						<Field label="Hoe lang">
							<Select
								items={DURATIONS}
								value={draft.duration}
								onValueChange={(value) => onDraftChange({
									...draft,
									duration: value ?? '',
								})}
							/>
						</Field>
					</FieldRow>
					<Field label="Wat">
						<TextInput
							required
							maxLength={100}
							value={draft.title}
							onChange={(change) => onDraftChange({
								...draft,
								title: change.target.value,
							})}
						/>
					</Field>
					<Field label="Waar of wat erbij (niet verplicht)">
						<TextInput
							maxLength={100}
							value={draft.note}
							onChange={(change) => onDraftChange({
								...draft,
								note: change.target.value,
							})}
						/>
					</Field>
					{days.length > 0 && (
						<Checkbox
							label="Alleen voor de staff"
							description="Zoals de opbouw: de bezoekers zien het niet"
							checked={draft.isStaffOnly}
							onCheckedChange={(isStaffOnly) => onDraftChange({
								...draft,
								isStaffOnly,
							})}
						/>
					)}
					<Field
						label="Host"
						description="Iemand uit de community, of leeg laten."
					>
						<TextInput
							icon="search"
							placeholder="Zoek op naam"
							value={draft.host ? draft.host.name : hostQuery}
							onChange={(change) => {
								onDraftChange({
									...draft,
									host: undefined,
								});
								onHostQueryChange(change.target.value);
							}}
						/>
					</Field>
					{!draft.host && hosts.isError && (
						<InlineError
							text="De leden zijn niet geladen."
							onRetry={() => hosts.refetch()}
						/>
					)}
					{!draft.host && cleanSearch(hostQuery).length >= MIN_SEARCH_LENGTH && hostResults.length > 0 && (
						<ul>
							{hostResults.map((host) => (
								<li key={host.memberId}>
									<ListItem
										title={host.name}
										icon="user"
										onClick={() => onDraftChange({
											...draft,
											host: {
												id: host.memberId,
												name: host.name,
											},
										})}
									/>
								</li>
							))}
						</ul>
					)}
				</>
			)}
		</Modal>
	);
};

const ProgrammeCard = ({
	eventId,
	items,
	days = [],
	hostNames,
	isEditable = false,
}: ProgrammeCardProps) => {
	const [draft, setDraft] = useState<ProgrammeDraft>();
	const [hostQuery, setHostQuery] = useState('');
	const saveItem = useSaveProgrammeItem();
	const moveItem = useMoveProgrammeItem();
	const removeItem = useRemoveProgrammeItem();

	const handleOpenDraft = (item?: Tables<'programme_items'>) => {
		setHostQuery('');
		setDraft(item
			? toProgrammeDraft(item, hostNames)
			: {
				...EMPTY_DRAFT,
				day: days[0]?.day ?? '',
			});
	};

	const handleSave = () => {
		if (!draft || !draft.time || !draft.title.trim()) {
			return;
		}

		saveItem.mutate({
			id: draft.id,
			eventId,
			fields: {
				day: draft.day || null,
				is_staff_only: draft.isStaffOnly,
				starts_at: draft.time,
				duration_minutes: draft.duration ? Number(draft.duration) : null,
				title: draft.title.trim(),
				note: draft.note.trim() || null,
				host_member_id: draft.host?.id ?? null,
			},
		}, { onSuccess: () => setDraft(undefined) });
	};

	return (
		<Card
			variant="outline"
			title="Programma"
			action={isEditable
				? {
					value: 'Onderdeel toevoegen',
					icon: 'plus',
					onClick: () => handleOpenDraft(),
				}
				: undefined}
			className="programme-card"
		>
			{items.length === 0 && <p className="body is-small">Nog geen programma.</p>}

			{items.length > 0 && groupByDay(items, days).map((group) => (
				<section key={group.label ?? 'all'}>
					{group.label && <h3 className="body is-small programme-card-day">{group.label}</h3>}
					<ProgrammeList
						items={group.items}
						hostNames={hostNames}
						isEditable={isEditable}
						onEdit={handleOpenDraft}
						onMove={(item, other) => moveItem.mutate({
							item,
							other,
						})}
						onRemove={(item) => removeItem.mutate(item)}
					/>
				</section>
			))}

			{isEditable && (
				<ProgrammeItemDialog
					draft={draft}
					days={days}
					hostQuery={hostQuery}
					isPending={saveItem.isPending}
					onDraftChange={setDraft}
					onHostQueryChange={setHostQuery}
					onClose={() => setDraft(undefined)}
					onConfirm={handleSave}
				/>
			)}
		</Card>
	);
};

export default ProgrammeCard;
