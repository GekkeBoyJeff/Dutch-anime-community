// ConventionContactDialog is the dialog "Contact toevoegen" and "Contact aanpassen" under a convention's "Contacten":
// the name of someone at the con, their role there, who they work for, how to reach them and a note. This dialog only
// asks; the part around it saves.

import { useState } from 'react';

import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import FieldRow from '@/materials/forms/FieldRow/FieldRow';
import TextArea from '@/materials/forms/TextArea/TextArea';
import TextInput from '@/materials/forms/TextInput/TextInput';

// Someone at the con as the dialog hands them back: what was typed, an empty field for none.
export type ConventionContactDraft = {
	name: string;
	role: string;
	organisation: string;
	email: string;
	phone: string;
	note: string;
};

export type ConventionContactDialogProps = {
	// The convention they are at, in the line under the title.
	conventionName: string;
	// The contact to change, as it is saved. Defaults to none: "Contact toevoegen".
	contact?: ConventionContactDraft;
	// Shows a spinner on the main button while the contact is saved.
	isPending: boolean;
	// Closes the dialog without saving.
	onClose: () => void;
	// Saves what was typed.
	onConfirm: (draft: ConventionContactDraft) => void;
};

// What a new contact starts with.
const NEW_CONTACT: ConventionContactDraft = {
	name: '',
	role: '',
	organisation: '',
	email: '',
	phone: '',
	note: '',
};

// A name and a role are needed; the rest may stay empty.
const ConventionContactDialog = ({
	conventionName,
	contact,
	isPending,
	onClose,
	onConfirm,
}: ConventionContactDialogProps) => {
	const [draft, setDraft] = useState<ConventionContactDraft>(contact ?? NEW_CONTACT);
	const isNew = contact === undefined;

	return (
		<Modal
			open
			onClose={onClose}
			title={isNew ? 'Contact toevoegen' : 'Contact aanpassen'}
			text={`Bij ${conventionName}.`}
			confirmLabel={isNew ? 'Toevoegen' : 'Opslaan'}
			isConfirmDisabled={!draft.name.trim() || !draft.role.trim()}
			isConfirmPending={isPending}
			onConfirm={() => onConfirm(draft)}
		>
			<Field label="Naam">
				<TextInput
					value={draft.name}
					maxLength={100}
					onChange={(change) => setDraft({
						...draft,
						name: change.target.value,
					})}
				/>
			</Field>
			<FieldRow>
				<Field label="Rol bij de con">
					<TextInput
						value={draft.role}
						placeholder="Bijv. Standhouders"
						maxLength={100}
						onChange={(change) => setDraft({
							...draft,
							role: change.target.value,
						})}
					/>
				</Field>
				<Field label="Organisatie">
					<TextInput
						value={draft.organisation}
						placeholder="Mag leeg"
						maxLength={100}
						onChange={(change) => setDraft({
							...draft,
							organisation: change.target.value,
						})}
					/>
				</Field>
			</FieldRow>
			<FieldRow>
				<Field label="E-mail">
					<TextInput
						type="email"
						value={draft.email}
						placeholder="Mag leeg"
						maxLength={200}
						onChange={(change) => setDraft({
							...draft,
							email: change.target.value,
						})}
					/>
				</Field>
				<Field label="Telefoon">
					<TextInput
						type="tel"
						value={draft.phone}
						placeholder="Mag leeg"
						maxLength={40}
						onChange={(change) => setDraft({
							...draft,
							phone: change.target.value,
						})}
					/>
				</Field>
			</FieldRow>
			<Field label="Notitie">
				<TextArea
					rows={2}
					value={draft.note}
					placeholder="Mag leeg"
					maxLength={500}
					onChange={(change) => setDraft({
						...draft,
						note: change.target.value,
					})}
				/>
			</Field>
		</Modal>
	);
};

export default ConventionContactDialog;
