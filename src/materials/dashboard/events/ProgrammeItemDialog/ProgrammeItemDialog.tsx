// ProgrammeItemDialog is "Onderdeel toevoegen" and "Onderdeel aanpassen": one part of an event's programme, with its
// time, how long it takes, what it is, a line and a host found by name. The "Programma" tab opens it for every part, and
// Start on a con day for a part of today that gets another time. It saves the part itself.

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import type { ConEditionDay } from '@/data/events/conEdition';
import { useSaveProgrammeItem } from '@/data/events/programme';
import { hostSearchQuery } from '@/data/members/memberSearches';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { cleanSearch, MIN_SEARCH_LENGTH } from '@/lib/cleanSearch';
import { formatDayTitle } from '@/lib/formatDates';
import ListItem from '@/materials/basics/ListItem/ListItem';
import InlineError from '@/materials/components/InlineError/InlineError';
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

// The lengths to choose from, with the part's own when the steps of a new edition gave it another one.
const buildDurations = (duration: string) => (DURATIONS.some((item) => item.value === duration)
	? DURATIONS
	: [
		...DURATIONS,
		{
			value: duration,
			label: `${duration} minuten`,
		},
	]);

const EMPTY_DRAFT: ProgrammeDraft = {
	time: '',
	duration: '60',
	title: '',
	note: '',
	day: '',
	isStaffOnly: false,
};

// What a part without a day says in the list and in the form: it is on every day of the con.
export const EVERY_DAY = 'Elke dag';

// A saved part as the dialog holds it. A host whose name is not known stays the host.
const toProgrammeDraft = (item: Tables<'programme_items'>, hostNames: Map<number, string>): ProgrammeDraft => {
	const hostId = item.host_member_id;

	return {
		time: item.starts_at.slice(0, 5),
		duration: item.duration_minutes ? String(item.duration_minutes) : '',
		title: item.title,
		note: item.note ?? '',
		day: item.day ?? '',
		isStaffOnly: item.is_staff_only,
		host: hostId === null
			? undefined
			: {
				id: hostId,
				name: hostNames.get(hostId) ?? 'Een lid',
			},
	};
};

export type ProgrammeItemDialogProps = {
	// The event the programme belongs to.
	eventId: number;
	// The part to change. Defaults to none: a new part.
	item?: Tables<'programme_items'>;
	// The days of a con to choose from. Empty for another event, whose parts have no day.
	days: ConEditionDay[];
	// The names of the hosts, by member id.
	hostNames: Map<number, string>;
	// The line under the title. Defaults to where the part shows.
	text?: string;
	// Called when the dialog closes, also once the part is saved.
	onClose: () => void;
};

// Drawn only while it is open, so it starts from the part as it is now.
const ProgrammeItemDialog = ({
	eventId,
	item,
	days,
	hostNames,
	text = 'Het staat op de pagina van het evenement, op volgorde van tijd.',
	onClose,
}: ProgrammeItemDialogProps) => {
	const saveItem = useSaveProgrammeItem();
	const [draft, setDraft] = useState<ProgrammeDraft>(() => (item
		? toProgrammeDraft(item, hostNames)
		: {
			...EMPTY_DRAFT,
			day: days[0]?.day ?? '',
		}));
	// What was typed as the host, before one is picked.
	const [hostQuery, setHostQuery] = useState('');
	// The same once typing pauses: the search the hosts are loaded for.
	const hostSearch = useDebouncedValue(hostQuery, 250);
	const hosts = useQuery(hostSearchQuery(hostSearch));
	const hostResults = hosts.data ?? [];

	const handleSave = () => {
		if (!draft.time || !draft.title.trim()) {
			return;
		}

		saveItem.mutate({
			id: item?.id,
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
		}, { onSuccess: onClose });
	};

	return (
		<Modal
			open
			onClose={onClose}
			title={item ? 'Onderdeel aanpassen' : 'Onderdeel toevoegen'}
			text={text}
			confirmLabel={item ? 'Opslaan' : 'Toevoegen'}
			isConfirmPending={saveItem.isPending}
			onConfirm={handleSave}
		>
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
						onValueChange={(day) => setDraft({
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
						onChange={(change) => setDraft({
							...draft,
							time: change.target.value,
						})}
					/>
				</Field>
				<Field label="Hoe lang">
					<Select
						items={buildDurations(draft.duration)}
						value={draft.duration}
						onValueChange={(value) => setDraft({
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
					onChange={(change) => setDraft({
						...draft,
						title: change.target.value,
					})}
				/>
			</Field>
			<Field label="Waar of wat erbij (niet verplicht)">
				<TextInput
					maxLength={100}
					value={draft.note}
					onChange={(change) => setDraft({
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
					onCheckedChange={(isStaffOnly) => setDraft({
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
						setDraft({
							...draft,
							host: undefined,
						});
						setHostQuery(change.target.value);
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
								onClick={() => setDraft({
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
		</Modal>
	);
};

export default ProgrammeItemDialog;
