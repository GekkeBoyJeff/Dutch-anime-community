// DeleteConventionDialog is the dialog "… verwijderen?" on a convention: what stays (its editions under Evenementen, the
// mail in Berichten) and what goes (its contacts, what was agreed and Praktisch), unlocked by typing its name. This
// dialog only asks; the page removes the convention.

import { useState } from 'react';

import type { LoadedConvention } from '@/data/cons/conventions';
import ListItem from '@/materials/basics/ListItem/ListItem';
import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import TextInput from '@/materials/forms/TextInput/TextInput';

export type DeleteConventionDialogProps = {
	// The convention to remove, with its editions and contacts, which the dialog counts.
	convention: LoadedConvention;
	// Shows a spinner on "Verwijderen" while the convention is removed.
	isPending: boolean;
	// Closes the dialog without removing anything.
	onClose: () => void;
	// Removes the convention, once its name is typed.
	onConfirm: () => void;
};

// "De 9 edities blijven", or for one "De editie blijft".
const describeEditions = (count: number): string => (count === 1 ? 'De editie blijft' : `De ${count} edities blijven`);

// "De 3 contacten, wat er is afgesproken en Praktisch.": what goes with the convention.
const describeWhatGoes = (contactCount: number): string => {
	if (contactCount === 0) {
		return 'Wat er is afgesproken en Praktisch.';
	}

	const contacts = contactCount === 1 ? 'Het contact' : `De ${contactCount} contacten`;

	return `${contacts}, wat er is afgesproken en Praktisch.`;
};

// Typing the name makes sure nobody removes a convention by a slip; its capitals do not matter, as the database keeps
// one convention per name whatever its capitals.
const DeleteConventionDialog = ({
	convention,
	isPending,
	onClose,
	onConfirm,
}: DeleteConventionDialogProps) => {
	const [typed, setTyped] = useState('');
	const { name } = convention.convention;
	const editionCount = convention.editions.length;
	const isNameTyped = typed.trim().toLowerCase() === name.toLowerCase();

	return (
		<Modal
			open
			onClose={onClose}
			variant="danger"
			title={`${name} verwijderen?`}
			text="Dit kan niet terug."
			confirmLabel="Verwijderen"
			isConfirmDisabled={!isNameTyped}
			isConfirmPending={isPending}
			onConfirm={onConfirm}
		>
			{editionCount > 0 && (
				<ListItem
					icon="check"
					title={describeEditions(editionCount)}
					sub="Onder Evenementen, met hun staff, rooster, aanmeldingen en documenten. Ze hebben daarna geen conventie."
				/>
			)}
			<ListItem
				icon="trash"
				title="Dit gaat weg"
				sub={describeWhatGoes(convention.contacts.length)}
			/>
			<ListItem
				icon="mail"
				title="De mail blijft"
				sub="In Berichten."
			/>
			<Field label={`Typ ${name} om te bevestigen`}>
				<TextInput
					value={typed}
					autoComplete="off"
					onChange={(change) => setTyped(change.target.value)}
				/>
			</Field>
		</Modal>
	);
};

export default DeleteConventionDialog;
