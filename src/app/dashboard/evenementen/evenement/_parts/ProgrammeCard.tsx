'use client';

// 'use client' makes this component also run in the browser: it keeps the part being written in state, searches hosts
// as you type and saves the programme there.

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import ListItem from '@/materials/basics/ListItem/ListItem';
import Card from '@/materials/components/Card/Card';
import InlineError from '@/materials/components/InlineError/InlineError';
import Menu from '@/materials/components/Menu/Menu';
import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import Select from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { Database } from '@/types/database.types';

import { hostSearchQuery } from '../../_data/searchHosts';
import { useMoveProgrammeItem } from '../_data/useMoveProgrammeItem';
import { useRemoveProgrammeItem } from '../_data/useRemoveProgrammeItem';
import { useSaveProgrammeItem } from '../_data/useSaveProgrammeItem';

// The programme of an event: per part its time, what happens, a line under it and who hosts it. Members read it on the
// event's page; the event team adds parts with a host from the community, changes, moves and removes them.

type ProgrammeItem = Database['public']['Tables']['programme_items']['Row'];

// A member who can host a part: their id and name.
type Host = {
	id: number;
	name: string;
};

// What the dialog holds while a part is added or changed.
type ProgrammeDraft = {
	// The part being changed; undefined for a new part.
	id?: number;
	time: string;
	duration: string;
	title: string;
	note: string;
	host?: Host;
};

type ProgrammeCardProps = {
	// The event the programme belongs to.
	eventId: number;
	// The parts, in order of time.
	items: ProgrammeItem[];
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
};

const ProgrammeCard = ({
	eventId,
	items,
	hostNames,
	isEditable = false,
}: ProgrammeCardProps) => {
	const [draft, setDraft] = useState<ProgrammeDraft>();
	const [hostQuery, setHostQuery] = useState('');
	// What was typed as the host, once typing pauses: the search the hosts are loaded for.
	const hostSearch = useDebouncedValue(hostQuery, 250);
	const hosts = useQuery(hostSearchQuery(hostSearch));
	const hostResults = hosts.data ?? [];
	const saveItem = useSaveProgrammeItem();
	const moveItem = useMoveProgrammeItem();
	const removeItem = useRemoveProgrammeItem();

	const handleOpenDraft = (item?: ProgrammeItem) => {
		setHostQuery('');

		if (!item) {
			setDraft(EMPTY_DRAFT);
			return;
		}

		const hostName = item.host_member_id ? hostNames.get(item.host_member_id) : undefined;

		setDraft({
			id: item.id,
			time: item.starts_at.slice(0, 5),
			duration: item.duration_minutes ? String(item.duration_minutes) : '',
			title: item.title,
			note: item.note ?? '',
			host: item.host_member_id && hostName
				? {
					id: item.host_member_id,
					name: hostName,
				}
				: undefined,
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
				starts_at: draft.time,
				duration_minutes: draft.duration ? Number(draft.duration) : null,
				title: draft.title.trim(),
				note: draft.note.trim() || null,
				host_member_id: draft.host?.id ?? null,
			},
		}, { onSuccess: () => setDraft(undefined) });
	};

	// Swaps the time of a part with its neighbour, so it moves one place up or down and the times stay in order.
	const handleMove = (index: number, step: -1 | 1) => {
		const item = items[index];
		const other = items[index + step];

		if (!item || !other) {
			return;
		}

		moveItem.mutate({
			item,
			other,
		});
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

			{items.length > 0 && (
				<ul className="programme-card-list">
					{items.map((item, index) => {
						const host = item.host_member_id ? hostNames.get(item.host_member_id) : undefined;
						const sub = [item.note, host && `Host: ${host}`].filter(Boolean).join(' · ');

						return (
							<li
								key={item.id}
								className="programme-card-row"
							>
								<span className="programme-card-time">{item.starts_at.slice(0, 5)}</span>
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
												onClick: () => handleOpenDraft(item),
											},
											{
												label: 'Eerder',
												icon: 'arrow-up',
												onClick: () => handleMove(index, -1),
											},
											{
												label: 'Later',
												icon: 'arrow-down',
												onClick: () => handleMove(index, 1),
											},
											{
												label: 'Verwijderen',
												icon: 'trash',
												isDanger: true,
												onClick: () => removeItem.mutate(item),
											},
										]}
									/>
								)}
							</li>
						);
					})}
				</ul>
			)}

			<Modal
				open={draft !== undefined}
				onOpenChange={(isOpen) => !isOpen && setDraft(undefined)}
				title={draft?.id ? 'Onderdeel aanpassen' : 'Onderdeel toevoegen'}
				text="Het staat op de pagina van het evenement, op volgorde van tijd."
				confirmLabel={draft?.id ? 'Opslaan' : 'Toevoegen'}
				isConfirmDisabled={saveItem.isPending}
				onConfirm={handleSave}
			>
				{draft && (
					<>
						<div className="events-form-pair">
							<Field label="Tijd">
								<TextInput
									type="time"
									size="small"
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
									size="small"
									items={DURATIONS}
									value={draft.duration}
									onValueChange={(value) => setDraft({
										...draft,
										duration: value ?? '',
									})}
								/>
							</Field>
						</div>
						<Field label="Wat">
							<TextInput
								size="small"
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
								size="small"
								maxLength={100}
								value={draft.note}
								onChange={(change) => setDraft({
									...draft,
									note: change.target.value,
								})}
							/>
						</Field>
						<Field
							label="Host"
							description="Iemand uit de community, of leeg laten."
						>
							<TextInput
								size="small"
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
						{!draft.host && hostQuery.trim().length >= 2 && hostResults.length > 0 && (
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
					</>
				)}
			</Modal>
		</Card>
	);
};

export default ProgrammeCard;
