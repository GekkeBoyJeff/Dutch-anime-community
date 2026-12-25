import { useState } from 'react';

import Pill from '@/materials/basics/Pill/Pill';
import Modal from '@/materials/components/Modal/Modal';
import Hint from '@/materials/dashboard/Hint/Hint';
import SearchChoice from '@/materials/dashboard/SearchChoice/SearchChoice';
import Field from '@/materials/forms/Field/Field';
import TextArea from '@/materials/forms/TextArea/TextArea';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { DossierMember } from '@/modules/members/data/dossier';
import { useAddLink } from '@/modules/members/data/dossier';
import { linkedMemberSearchQuery } from '@/modules/members/data/memberSearches';
import { useMemberSearch } from '@/modules/members/hooks/useMemberSearch';
import type { LinkKind } from '@/modules/members/lib/linkKinds';
import { LINK_KIND_LABELS } from '@/modules/members/lib/linkKinds';
import { isDiscordMessageUrl } from '@/modules/members/pages/DossierPage/isDiscordMessageUrl';

export type MemberLinkDialogProps = {
	// The member whose dossier it opens from; the search leaves them out.
	member: DossierMember;
	// Closes the dialog: without a link, or once the link is added.
	onClose: () => void;
};

// The kinds of link as pills, in the order LINK_KIND_LABELS lists them.
const KINDS = Object.keys(LINK_KIND_LABELS) as LinkKind[];

/**
 * MemberLinkDialog is the dialog "Koppeling toevoegen", from the tab "Koppelingen" of a dossier: with whom (searched by
 * name), what kind, a note, and the message in Discord it is about when there is one. The link then stands in both
 * members' dossiers. The dialog adds the link itself (useAddLink) and closes once that is done.
 */
const MemberLinkDialog = ({
	member,
	onClose,
}: MemberLinkDialogProps) => {
	const addLink = useAddLink();
	// While the link is being added the dialog stays open: closed and opened again, "Toevoegen" would add a second one.
	const handleClose = () => {
		if (!addLink.isPending) {
			onClose();
		}
	};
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

		addLink.mutate({
			member,
			other,
			kind,
			note: note.trim(),
			messageUrl: messageUrl.trim() || undefined,
		}, { onSuccess: onClose });
	};

	return (
		<Modal
			open
			onClose={handleClose}
			title="Koppeling toevoegen"
			confirmLabel="Toevoegen"
			isConfirmDisabled={!other || note.trim() === '' || isMessageUrlWrong}
			isConfirmPending={addLink.isPending}
			onConfirm={handleConfirm}
			className="member-link-dialog"
		>
			<SearchChoice
				label="Met wie"
				placeholder="Naam of Discord-naam"
				{...search.field}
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
					onValueChange={setNote}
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
					onValueChange={setMessageUrl}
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
