'use client';

// 'use client' makes this component also run in the browser: it keeps the part being written in state and saves it
// there.

import { useState } from 'react';

import { getSupabase } from '@/lib/supabase';
import Button from '@/materials/basics/Button/Button';
import ListItem from '@/materials/basics/ListItem/ListItem';
import Menu from '@/materials/components/Menu/Menu';
import Modal from '@/materials/components/Modal/Modal';
import { notify } from '@/materials/components/Notification/Notification';
import Field from '@/materials/forms/Field/Field';
import Select from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { Database } from '@/types/database.types';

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
	// Called after a change, so the page loads the programme again. Defaults to none.
	onChange?: () => void;
};

const DURATION_OPTIONS = [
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
	onChange,
}: ProgrammeCardProps) => {
	const [draft, setDraft] = useState<ProgrammeDraft>();
	const [hostSearch, setHostSearch] = useState('');
	const [hostResults, setHostResults] = useState<Host[]>([]);
	const supabase = getSupabase();

	const showError = () => notify({
		title: 'Dat lukte niet. Probeer het opnieuw.',
		type: 'error',
	});

	const handleOpenDraft = (item?: ProgrammeItem) => {
		setHostSearch('');
		setHostResults([]);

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

	// Looks up hosts by name while typing. search_hosts only answers the event team.
	const handleHostSearch = async (search: string) => {
		setHostSearch(search);

		if (search.trim().length < 2) {
			setHostResults([]);
			return;
		}

		const { data, error } = await supabase.rpc('search_hosts', { search });

		if (error) {
			return;
		}

		setHostResults(data.map((member) => ({
			id: member.member_id,
			name: member.name,
		})));
	};

	const handleSave = async () => {
		if (!draft || !draft.time || !draft.title.trim()) {
			return;
		}

		const values = {
			starts_at: draft.time,
			duration_minutes: draft.duration ? Number(draft.duration) : null,
			title: draft.title.trim(),
			note: draft.note.trim() || null,
			host_member_id: draft.host?.id ?? null,
		};
		const { error } = draft.id
			? await supabase.from('programme_items').update(values).eq('id', draft.id)
			: await supabase.from('programme_items').insert({
				...values,
				event_id: eventId,
			});

		if (error) {
			showError();
			return;
		}

		notify({ title: draft.id ? 'Het onderdeel is aangepast.' : 'Het onderdeel staat in het programma.' });
		setDraft(undefined);
		onChange?.();
	};

	// Swaps the time of a part with its neighbour, so it moves one place up or down and the times stay in order.
	const handleMove = async (index: number, step: -1 | 1) => {
		const item = items[index];
		const other = items[index + step];

		if (!item || !other) {
			return;
		}

		const first = await supabase.from('programme_items').update({ starts_at: other.starts_at }).eq('id', item.id);
		const second = await supabase.from('programme_items').update({ starts_at: item.starts_at }).eq('id', other.id);

		if (first.error || second.error) {
			showError();
		}

		onChange?.();
	};

	const handleRemove = async (item: ProgrammeItem) => {
		const { error } = await supabase.from('programme_items').delete().eq('id', item.id);

		if (error) {
			showError();
			return;
		}

		notify({ title: `${item.title} is uit het programma.` });
		onChange?.();
	};

	return (
		<section className="event-page-card">
			<div className="event-page-card-head">
				<h2 className="title is-h4">Programma</h2>
				{isEditable && (
					<Button
						variant="outline"
						size="small"
						value="Onderdeel toevoegen"
						icon="plus"
						onClick={() => handleOpenDraft()}
					/>
				)}
			</div>

			{items.length === 0 && <p className="body is-small">Nog geen programma.</p>}

			{items.length > 0 && (
				<ul className="event-programme">
					{items.map((item, index) => {
						const host = item.host_member_id ? hostNames.get(item.host_member_id) : undefined;
						const sub = [item.note, host && `Host: ${host}`].filter(Boolean).join(' · ');

						return (
							<li
								key={item.id}
								className="event-programme-row"
							>
								<span className="event-programme-time">{item.starts_at.slice(0, 5)}</span>
								<span className="event-programme-text">
									<span className="event-programme-title">{item.title}</span>
									{sub && <span className="event-programme-sub">{sub}</span>}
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
												onClick: () => handleRemove(item),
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
				onConfirm={handleSave}
				content={draft && (
					<div className="event-programme-form">
						<div className="event-form-pair">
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
									options={DURATION_OPTIONS}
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
								value={draft.host ? draft.host.name : hostSearch}
								onChange={(change) => {
									setDraft({
										...draft,
										host: undefined,
									});
									handleHostSearch(change.target.value);
								}}
							/>
						</Field>
						{!draft.host && hostResults.length > 0 && (
							<ul className="event-host-results">
								{hostResults.map((host) => (
									<li key={host.id}>
										<ListItem
											title={host.name}
											icon="user"
											onClick={() => setDraft({
												...draft,
												host,
											})}
										/>
									</li>
								))}
							</ul>
						)}
					</div>
				)}
			/>
		</section>
	);
};

export default ProgrammeCard;
