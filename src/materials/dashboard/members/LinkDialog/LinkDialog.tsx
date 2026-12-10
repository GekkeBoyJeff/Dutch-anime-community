import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import type { DossierMember, DossierTicket } from '@/data/members/dossier';
import { LINK_KIND_LABELS } from '@/data/members/links';
import type { LinkKind, NewLink } from '@/data/members/links';
import { memberSearchQuery } from '@/data/members/members';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import Pill from '@/materials/basics/Pill/Pill';
import InlineError from '@/materials/components/InlineError/InlineError';
import Modal from '@/materials/components/Modal/Modal';
import Hint from '@/materials/dashboard/Hint/Hint';
import Field from '@/materials/forms/Field/Field';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import Select from '@/materials/forms/Select/Select';
import TextArea from '@/materials/forms/TextArea/TextArea';
import TextInput from '@/materials/forms/TextInput/TextInput';


// The dialog "Koppeling toevoegen", from the tab "Koppelingen" of a dossier: with whom (searched by name), what kind, a
// note, and optionally a ticket.

type LinkDialogProps = {
	member: DossierMember;
	// The tickets this member was in, to pick one the link is about. Picking one is optional.
	tickets: DossierTicket[];
	isPending: boolean;
	onClose: () => void;
	onConfirm: (link: NewLink) => void;
};

// The kinds of link as pills, in the order LINK_KIND_LABELS lists them.
const KINDS = Object.keys(LINK_KIND_LABELS) as LinkKind[];

// The value of the ticket list for "no ticket".
const NO_TICKET = 'none';

const LinkDialog = ({
	member,
	tickets,
	isPending,
	onClose,
	onConfirm,
}: LinkDialogProps) => {
	const [query, setQuery] = useState('');
	// What was typed, once typing pauses: the search the choices are loaded for.
	const search = useDebouncedValue(query, 250);
	const found = useQuery(memberSearchQuery(search, member.id));
	// Without a search, or when it did not load, there is nothing to choose.
	const results = found.data ?? [];
	const [otherId, setOtherId] = useState<string>();
	const [kind, setKind] = useState<LinkKind>('fight');
	const [note, setNote] = useState('');
	const [ticketId, setTicketId] = useState(NO_TICKET);
	const other = results.find((result) => String(result.id) === otherId);

	const handleOpenChange = (isOpen: boolean) => {
		if (!isOpen) {
			onClose();
		}
	};

	const handleConfirm = () => {
		if (!other) {
			return;
		}

		onConfirm({
			member,
			other,
			kind,
			note: note.trim(),
			ticket: tickets.find((ticket) => String(ticket.id) === ticketId),
		});
	};

	return (
		<Modal
			open
			onOpenChange={handleOpenChange}
			title="Koppeling toevoegen"
			text={`Context tussen ${member.name} en een ander lid.`}
			confirmLabel="Toevoegen"
			isConfirmDisabled={!other || note.trim() === '' || isPending}
			onConfirm={handleConfirm}
			className="dossier-dialog"
		>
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

			{found.isError && (
				<InlineError
					text="De leden zijn niet geladen."
					onRetry={() => found.refetch()}
				/>
			)}

			{results.length > 0 && (
				<RadioGroup
					variant="card"
					ariaLabel="Met wie"
					value={otherId ?? ''}
					onValueChange={setOtherId}
					items={results.map((result) => ({
						value: String(result.id),
						label: result.name,
						description: result.isInServer ? result.handle : `${result.handle} · niet meer in de server`,
					}))}
				/>
			)}

			<Field label="Wat voor koppeling">
				<div
					className="dossier-dialog-pills"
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
						items={[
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
		</Modal>
	);
};

export default LinkDialog;
