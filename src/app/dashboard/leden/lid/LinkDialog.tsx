'use client';

// 'use client' makes this dialog also run in the browser: it searches members as you type and keeps the form in state.

import { useEffect, useState } from 'react';

import { getSupabase } from '@/lib/supabase';
import Pill from '@/materials/basics/Pill/Pill';
import Modal from '@/materials/components/Modal/Modal';
import { notify } from '@/materials/components/Notification/Notification';
import Hint from '@/materials/dashboard/Hint/Hint';
import Field from '@/materials/forms/Field/Field';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import Select from '@/materials/forms/Select/Select';
import TextArea from '@/materials/forms/TextArea/TextArea';
import TextInput from '@/materials/forms/TextInput/TextInput';

import { LINK_KIND_LABELS } from './History';
import type { DossierMember, DossierTicket, LinkKind, LinkedMember } from './loadDossier';

// The dialog "Koppeling toevoegen", from the tab "Koppelingen" of a dossier: with whom (searched by name), what kind, a
// note, and optionally a ticket. It is one row in the database that both members' dossiers show.

type LinkDialogProps = {
	// The member whose dossier it is added from.
	member: DossierMember;
	// The tickets this member was in, to pick one the koppeling is about. Picking one is optional.
	tickets: DossierTicket[];
	// Called when the dialog closes without adding.
	onClose: () => void;
	// Called after the koppeling is added.
	onAdded: () => void;
};

// How many members the search shows.
const RESULT_COUNT = 5;

const KINDS: LinkKind[] = ['fight', 'drove_away', 'same_person', 'other'];

// The value of the ticket list for "no ticket".
const NO_TICKET = 'geen';

// Looks members up by name or Discord name for "Met wie", leaving out the member of the dossier. Characters that mean
// something in a PostgREST filter are dropped from what is typed, so the search cannot change the filter.
const searchMembers = async (query: string, exceptId: number): Promise<LinkedMember[]> => {
	const search = query.replace(/[,()*%\\:"]/g, ' ').trim();

	if (!search) {
		return [];
	}

	const { data, error } = await getSupabase()
		.from('members')
		.select('id, display_name, discord_name, discord_handle, discord_avatar_url, in_server')
		.or(`display_name.ilike.*${search}*,discord_name.ilike.*${search}*,discord_handle.ilike.*${search}*`)
		.neq('id', exceptId)
		.order('discord_name')
		.limit(RESULT_COUNT);

	if (error) {
		throw error;
	}

	return data.map((row) => ({
		id: row.id,
		name: row.display_name ?? row.discord_name,
		handle: `@${row.discord_handle}`,
		avatarUrl: row.discord_avatar_url ?? undefined,
		isInServer: row.in_server,
	}));
};

const LinkDialog = ({
	member,
	tickets,
	onClose,
	onAdded,
}: LinkDialogProps) => {
	const [query, setQuery] = useState('');
	const [results, setResults] = useState<LinkedMember[]>([]);
	const [otherId, setOtherId] = useState<string>();
	const [kind, setKind] = useState<LinkKind>('fight');
	const [note, setNote] = useState('');
	const [ticketId, setTicketId] = useState(NO_TICKET);
	const [isSaving, setIsSaving] = useState(false);
	const other = results.find((result) => String(result.id) === otherId);

	useEffect(() => {
		// Waits a moment after typing, so the database is not asked for every letter.
		const timer = setTimeout(() => {
			searchMembers(query, member.id)
				.then(setResults)
				.catch(() => setResults([]));
		}, 250);

		return () => clearTimeout(timer);
	}, [query, member.id]);

	const handleOpenChange = (isOpen: boolean) => {
		if (!isOpen) {
			onClose();
		}
	};

	const handleConfirm = async () => {
		if (!other) {
			return;
		}

		setIsSaving(true);

		const { error } = await getSupabase().from('member_links').insert({
			member_id: member.id,
			other_member_id: other.id,
			kind,
			note: note.trim(),
			ticket_id: ticketId === NO_TICKET ? null : Number(ticketId),
		});

		setIsSaving(false);

		if (error) {
			notify({
				title: 'De koppeling is niet toegevoegd. Probeer het opnieuw.',
				type: 'error',
			});
			return;
		}

		notify({ title: `De koppeling staat bij ${member.name} en bij ${other.name}.` });
		onAdded();
	};

	return (
		<Modal
			open
			onOpenChange={handleOpenChange}
			title="Koppeling toevoegen"
			text={`Context tussen ${member.name} en een ander lid.`}
			confirmLabel="Toevoegen"
			isConfirmDisabled={!other || note.trim() === '' || isSaving}
			onConfirm={handleConfirm}
			content={(
				<div className="leden-dialog">
					<Field label="Met wie">
						<TextInput
							type="search"
							size="small"
							icon="search"
							placeholder="Naam of Discord-naam"
							value={query}
							onChange={(change) => setQuery(change.target.value)}
						/>
					</Field>

					{results.length > 0 && (
						<RadioGroup
							variant="card"
							ariaLabel="Met wie"
							value={otherId ?? ''}
							onValueChange={setOtherId}
							options={results.map((result) => ({
								value: String(result.id),
								label: result.name,
								description: result.isInServer ? result.handle : `${result.handle} · niet meer in de server`,
							}))}
						/>
					)}

					<Field label="Wat voor koppeling">
						<div
							className="leden-pills"
							role="group"
							aria-label="Wat voor koppeling"
						>
							{KINDS.map((option) => (
								<Pill
									key={option}
									value={LINK_KIND_LABELS[option]}
									isActive={kind === option}
									onClick={() => setKind(option)}
								/>
							))}
						</div>
					</Field>

					<Field label="Notitie">
						<TextArea
							size="small"
							rows={3}
							maxLength={1000}
							value={note}
							onChange={(change) => setNote(change.target.value)}
						/>
					</Field>

					{tickets.length > 0 && (
						<Field label="Ticket (niet verplicht)">
							<Select
								size="small"
								value={ticketId}
								onValueChange={(value) => setTicketId(value ?? NO_TICKET)}
								options={[
									{
										value: NO_TICKET,
										label: 'Geen ticket',
									},
									...tickets.map((ticket) => ({
										value: String(ticket.id),
										label: `${ticket.number} · ${ticket.subject}`,
									})),
								]}
							/>
						</Field>
					)}

					<Hint
						icon="lock"
						text={`Komt bij ${member.name} en bij ${other?.name ?? 'het andere lid'} onder Koppelingen. Alleen de yakuza zien het.`}
					/>
				</div>
			)}
		/>
	);
};

export default LinkDialog;
