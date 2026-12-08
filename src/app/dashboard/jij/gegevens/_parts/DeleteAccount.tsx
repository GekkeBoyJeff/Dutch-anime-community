'use client';

// 'use client' makes this component also run in the browser: it keeps the open dialog and the typed word in state.

import { useState } from 'react';
import type { ChangeEvent } from 'react';

import Icon from '@/materials/basics/Icon/Icon';
import ListItem from '@/materials/basics/ListItem/ListItem';
import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import TextInput from '@/materials/forms/TextInput/TextInput';

// "Account verwijderen" under "Jij › Gegevens": the row that opens the dialog, and the dialog that says what goes and
// what stays before you type VERWIJDEREN. The page deletes the account (useDeleteAccount).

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

type DeleteAccountProps = {
	// Whether the account is being deleted, or is gone: the button in the dialog is off then.
	isDeleting: boolean;
	// Called when the member confirms, with the word typed; the page deletes the account.
	onConfirm: () => void;
};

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
				isConfirmDisabled={typed !== CONFIRM_WORD || isDeleting}
				onConfirm={onConfirm}
				onOpenChange={setIsOpen}
				className="delete-account"
			>
				<p className="delete-account-heading">Dit gaat weg</p>
				<ul className="delete-account-list">
					{WHAT_GOES.map((item) => (
						<li
							key={item}
							className="delete-account-item"
						>
							<Icon name="check" />
							{item}
						</li>
					))}
				</ul>
				<p className="delete-account-heading">Dit blijft staan</p>
				<ul className="delete-account-list">
					{WHAT_STAYS.map((item) => (
						<li
							key={item}
							className="delete-account-item"
						>
							<Icon name="lock" />
							{item}
						</li>
					))}
				</ul>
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
