'use client';

// 'use client' makes this component also run in the browser: it keeps the open dialog and the typed word in state.

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { ChangeEvent } from 'react';

import { getSupabase } from '@/lib/supabase';
import Icon from '@/materials/basics/Icon/Icon';
import ListItem from '@/materials/basics/ListItem/ListItem';
import Modal from '@/materials/components/Modal/Modal';
import { notify } from '@/materials/components/Notification/Notification';
import Field from '@/materials/forms/Field/Field';
import TextInput from '@/materials/forms/TextInput/TextInput';

import './DeleteAccount.scss';

// "Account verwijderen" under "Jij › Gegevens": the row that opens the dialog, and the dialog that says what goes and
// what stays before you type VERWIJDEREN. Afterwards you land on /account-verwijderd/, which signs you out.

// The word to type before the account goes. Typing it makes sure nobody deletes their account by a slip of the thumb.
const CONFIRM_WORD = 'VERWIJDEREN';

// What goes and what stays, as the dialog lists them before you decide.
const WHAT_GOES = [
	'Je kaart en je bezoeken aan de stand',
	'Je aanmeldingen en je wachtlijsten',
	'Je gegevens, je foto en je meldingen',
	'Je antwoorden op enquêtes die op jouw naam staan',
];
const WHAT_STAYS = [
	'Warns en notities van de yakuza',
	'Bans',
];

const DeleteAccount = () => {
	const router = useRouter();
	const [isOpen, setIsOpen] = useState(false);
	const [typed, setTyped] = useState('');
	const [isDeleting, setIsDeleting] = useState(false);

	const handleOpen = () => {
		setTyped('');
		setIsOpen(true);
	};

	const handleTypedChange = (event: ChangeEvent<HTMLInputElement>) => {
		setTyped(event.target.value);
	};

	// The database function delete_my_account() can only delete the account of whoever calls it.
	const handleDelete = async () => {
		setIsDeleting(true);
		const { error } = await getSupabase().rpc('delete_my_account');

		if (error) {
			setIsDeleting(false);
			notify({
				type: 'error',
				title: 'Je account is niet verwijderd. Probeer het nog eens.',
			});
			return;
		}

		router.replace('/account-verwijderd/');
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
				onConfirm={handleDelete}
				onOpenChange={setIsOpen}
				content={(
					<div className="delete-account">
						<p className="delete-account-heading">Dit gaat weg</p>
						<ul className="delete-account-list">
							{WHAT_GOES.map((item) => (
								<li key={item}>
									<Icon name="check" />
									{item}
								</li>
							))}
						</ul>
						<p className="delete-account-heading">Dit blijft staan</p>
						<ul className="delete-account-list">
							{WHAT_STAYS.map((item) => (
								<li key={item}>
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
					</div>
				)}
			/>
		</>
	);
};

export default DeleteAccount;
