// DeleteConventionDialog is the dialog "… verwijderen?" on a convention: what stays (its editions under Evenementen, the
// mail in Berichten) and what goes (its contacts, what was agreed, Praktisch and its documents), unlocked by typing its
// name. This dialog only asks; the page removes the convention.

import { useState } from 'react';

import type { LoadedConvention } from '@/data/cons/conventions';
import { formatList } from '@/lib/formatList';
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

// "De 3 contacten, wat er is afgesproken, Praktisch en de documenten.": what goes with the convention. The documents are
// not counted: those of a draft edition go too, and a member without edit access to Evenementen does not see them.
const describeWhatGoes = (contactCount: number): string => {
	const parts = ['wat er is afgesproken', 'Praktisch', 'de documenten'];

	if (contactCount === 1) {
		parts.unshift('het contact');
	}

	if (contactCount > 1) {
		parts.unshift(`de ${contactCount} contacten`);
	}

	const sentence = formatList(parts);

	return `${sentence.charAt(0).toUpperCase()}${sentence.slice(1)}.`;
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
					sub="Onder Evenementen, met hun staff, rooster en aanmeldingen. Ze hebben daarna geen conventie."
				/>
			)}
			<ListItem
				icon="trash"
				title="Dit gaat weg"
				sub={describeWhatGoes(convention.people.length)}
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
