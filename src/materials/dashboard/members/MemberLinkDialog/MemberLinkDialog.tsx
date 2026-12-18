// MemberLinkDialog is the dialog "Koppeling toevoegen", from the tab "Koppelingen" of a dossier: with whom (searched by
// name), what kind, a note, and the message in Discord it is about when there is one.

import { useState } from 'react';

import type { DossierMember, LinkedMember } from '@/data/members/dossier';
import { linkedMemberSearchQuery } from '@/data/members/memberSearches';
import { useMemberSearch } from '@/hooks/members/useMemberSearch';
import { isDiscordMessageUrl } from '@/lib/members/isDiscordMessageUrl';
import { LINK_KIND_LABELS } from '@/lib/members/linkKinds';
import type { LinkKind } from '@/lib/members/linkKinds';
import Pill from '@/materials/basics/Pill/Pill';
import Modal from '@/materials/components/Modal/Modal';
import Hint from '@/materials/dashboard/Hint/Hint';
import MemberSearch from '@/materials/dashboard/MemberSearch/MemberSearch';
import Field from '@/materials/forms/Field/Field';
import TextArea from '@/materials/forms/TextArea/TextArea';
import TextInput from '@/materials/forms/TextInput/TextInput';

// A link as the dialog sends it: from the member of the dossier to the other member, with the link to the message in
// Discord it is about, or none.
export type NewLink = {
	member: DossierMember;
	other: LinkedMember;
	kind: LinkKind;
	note: string;
	messageUrl?: string;
};

export type MemberLinkDialogProps = {
	// The member whose dossier it opens from; the search leaves them out.
	member: DossierMember;
	// Shows a spinner on "Toevoegen" while the link is saved.
	isPending: boolean;
	// Closes the dialog without a link.
	onClose: () => void;
	// Adds the link: the other member, the kind and the note.
	onConfirm: (link: NewLink) => void;
};

// The kinds of link as pills, in the order LINK_KIND_LABELS lists them.
const KINDS = Object.keys(LINK_KIND_LABELS) as LinkKind[];

const MemberLinkDialog = ({
	member,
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
	const [messageUrl, setMessageUrl] = useState('');
	const isMessageUrlWrong = messageUrl.trim() !== '' && !isDiscordMessageUrl(messageUrl.trim());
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
			messageUrl: messageUrl.trim() || undefined,
		});
	};

	return (
		<Modal
			open
			onClose={onClose}
			title="Koppeling toevoegen"
			confirmLabel="Toevoegen"
			isConfirmDisabled={!other || note.trim() === '' || isMessageUrlWrong}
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
					rows={3}
					maxLength={1000}
					value={note}
					onChange={(change) => setNote(change.target.value)}
				/>
			</Field>

			<Field
				label="Bericht in Discord (niet verplicht)"
				error="Plak de link van een bericht in Discord."
				isInvalid={isMessageUrlWrong}
			>
				<TextInput
					type="url"
					placeholder="https://discord.com/channels/…"
					value={messageUrl}
					onChange={(change) => setMessageUrl(change.target.value)}
				/>
			</Field>

			<Hint
				icon="lock"
				text={`Komt bij ${member.name} en bij ${other?.name ?? 'het andere lid'} onder Koppelingen. Alleen de yakuza zien het.`}
			/>
		</Modal>
	);
};

export default MemberLinkDialog;
