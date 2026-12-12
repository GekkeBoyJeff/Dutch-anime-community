// MemberLinkDialog is the dialog "Koppeling toevoegen", from the tab "Koppelingen" of a dossier: with whom (searched by
// name), what kind, a note, and optionally a ticket.

import { useState } from 'react';

import type { DossierMember, DossierTicket, LinkedMember } from '@/data/members/dossier';
import { linkedMemberSearchQuery } from '@/data/members/memberSearches';
import { useMemberSearch } from '@/hooks/members/useMemberSearch';
import { LINK_KIND_LABELS } from '@/lib/members/linkKinds';
import type { LinkKind } from '@/lib/members/linkKinds';
import Pill from '@/materials/basics/Pill/Pill';
import Modal from '@/materials/components/Modal/Modal';
import Hint from '@/materials/dashboard/Hint/Hint';
import MemberSearch from '@/materials/dashboard/MemberSearch/MemberSearch';
import Field from '@/materials/forms/Field/Field';
import Select from '@/materials/forms/Select/Select';
import TextArea from '@/materials/forms/TextArea/TextArea';

// A link as the dialog sends it: from the member of the dossier to the other member.
export type NewLink = {
	member: DossierMember;
	other: LinkedMember;
	kind: LinkKind;
	note: string;
	// The ticket it is about, when there is one.
	ticket?: DossierTicket;
};

export type MemberLinkDialogProps = {
	// The member whose dossier it opens from; the search leaves them out.
	member: DossierMember;
	// The tickets this member was in, to pick one the link is about. Picking one is optional.
	tickets: DossierTicket[];
	// Shows a spinner on "Toevoegen" while the link is saved.
	isPending: boolean;
	// Closes the dialog without a link.
	onClose: () => void;
	// Adds the link: the other member, the kind, the note and the ticket.
	onConfirm: (link: NewLink) => void;
};

// The kinds of link as pills, in the order LINK_KIND_LABELS lists them.
const KINDS = Object.keys(LINK_KIND_LABELS) as LinkKind[];

// The value of the ticket list for "no ticket".
const NO_TICKET = 'none';

const MemberLinkDialog = ({
	member,
	tickets,
	isPending,
	onClose,
	onConfirm,
}: MemberLinkDialogProps) => {
	const search = useMemberSearch((text) => linkedMemberSearchQuery(text, member.id), (result) => ({
		value: String(result.id),
		label: result.name,
		description: result.isInServer ? result.handle : `${result.handle} · niet meer in de server`,
	}));
	const [kind, setKind] = useState<LinkKind>('fight');
	const [note, setNote] = useState('');
	const [ticketId, setTicketId] = useState(NO_TICKET);
	const other = search.chosen;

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
			onClose={onClose}
			title="Koppeling toevoegen"
			text={`Context tussen ${member.name} en een ander lid.`}
			confirmLabel="Toevoegen"
			isConfirmDisabled={!other || note.trim() === ''}
			isConfirmPending={isPending}
			onConfirm={handleConfirm}
			className="member-link-dialog"
		>
			<MemberSearch
				label="Met wie"
				placeholder="Naam of Discord-naam"
				query={search.query}
				items={search.items}
				value={search.chosenId}
				status={search.status}
				onQueryChange={search.changeQuery}
				onValueChange={search.choose}
				onRetry={search.retry}
			/>

			<Field label="Wat voor koppeling">
				<div
					className="member-link-dialog-pills"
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

export default MemberLinkDialog;
