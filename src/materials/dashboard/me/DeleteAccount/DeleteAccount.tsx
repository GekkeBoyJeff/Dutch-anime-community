// DeleteAccount is "Account verwijderen" under "Jij › Gegevens": the row that opens the dialog, and the dialog that says
// what goes and what stays before you type VERWIJDEREN. The page deletes the account (useDeleteAccount).

import { useState } from 'react';
import type { ChangeEvent } from 'react';

import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import ListItem from '@/materials/basics/ListItem/ListItem';
import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import TextInput from '@/materials/forms/TextInput/TextInput';

// The word to type before the account goes. Typing it makes sure nobody deletes their account by a slip of the thumb.
const CONFIRM_WORD = 'VERWIJDEREN';

// What goes and what stays, as the dialog lists them before you decide.
const WHAT_GOES = [
	'Je kaart en je bezoeken aan de stand',
	'Je aanmeldingen en je wachtlijsten',
	'Je gegevens, je foto, je banner en je meldingen',
	'Je antwoorden op enquêtes die op jouw naam staan',
];
const WHAT_STAYS = [
	'Warns en notities van de yakuza',
	'Bans',
];

export type DeleteAccountProps = {
	// Whether the account is being deleted, or is gone: the button in the dialog shows a spinner then.
	isDeleting: boolean;
	// Deletes the account, once VERWIJDEREN is typed.
	onConfirm: () => void;
};

type DeleteAccountListProps = {
	// The line above the list: "Dit gaat weg" or "Dit blijft staan".
	heading: string;
	// The icon before each line.
	icon: IconName;
	// The lines of the list.
	items: string[];
};

// One list in the dialog, with its heading: what goes, or what stays.
const DeleteAccountList = ({
	heading,
	icon,
	items,
}: DeleteAccountListProps) => (
	<>
		<p className="delete-account-heading">{heading}</p>
		<ul className="delete-account-list">
			{items.map((item) => (
				<li
					key={item}
					className="delete-account-item"
				>
					<Icon name={icon} />
					{item}
				</li>
			))}
		</ul>
	</>
);

const DeleteAccount = ({
	isDeleting,
	onConfirm,
}: DeleteAccountProps) => {
	const [isOpen, setIsOpen] = useState(false);
	const [typed, setTyped] = useState('');

	const handleOpen = () => {
		setTyped('');
		setIsOpen(true);
	};

	const handleTypedChange = (event: ChangeEvent<HTMLInputElement>) => {
		setTyped(event.target.value);
	};

	return (
		<>
			<ListItem
				title="Account verwijderen"
				sub="Alles gaat weg, behalve warns en notities"
				icon="trash"
				trailingIcon="arrow-right"
				onClick={handleOpen}
			/>
			<Modal
				open={isOpen}
				variant="danger"
				title="Je account verwijderen?"
				text="Dit kan niet terug."
				confirmLabel="Account verwijderen"
				isConfirmDisabled={typed !== CONFIRM_WORD}
				isConfirmPending={isDeleting}
				onConfirm={onConfirm}
				onClose={() => setIsOpen(false)}
				className="delete-account"
			>
				<DeleteAccountList
					heading="Dit gaat weg"
					icon="check"
					items={WHAT_GOES}
				/>
				<DeleteAccountList
					heading="Dit blijft staan"
					icon="lock"
					items={WHAT_STAYS}
				/>
				<p className="body is-small delete-account-why">Om de server veilig te houden. Het staat dan alleen op je Discord-ID, niet meer op je naam.</p>
				<Field label={`Typ ${CONFIRM_WORD} om te bevestigen`}>
					<TextInput
						size="small"
						value={typed}
						autoComplete="off"
						onChange={handleTypedChange}
					/>
				</Field>
			</Modal>
		</>
	);
};

export default DeleteAccount;
