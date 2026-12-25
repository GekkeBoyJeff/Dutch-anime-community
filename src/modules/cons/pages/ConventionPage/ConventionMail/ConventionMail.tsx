import { useState } from 'react';

import Button from '@/materials/basics/Button/Button';
import Stack from '@/materials/basics/Stack/Stack';
import Tag from '@/materials/basics/Tag/Tag';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import ListItem from '@/materials/components/ListItem/ListItem';
import Modal from '@/materials/components/Modal/Modal';
import Hint from '@/materials/dashboard/Hint/Hint';
import Field from '@/materials/forms/Field/Field';
import TextArea from '@/materials/forms/TextArea/TextArea';
import { useChangeConventionMailAddresses } from '@/modules/cons/data/conventionMail';
import type { LoadedConvention } from '@/modules/cons/data/conventions';

export type ConventionMailProps = {
	// The convention with its addresses and its mail, as its page loaded it.
	convention: LoadedConvention;
};

// Typed text as a list of its lines, without empty lines and without spaces around them.
const splitLines = (typed: string): string[] => typed
	.split('\n')
	.map((line) => line.trim())
	.filter((line) => line !== '');

/**
 * ConventionMail is the tab "Mail" of a convention: a band with the addresses and domains whose mail belongs to the con
 * and "Adres" to change them, and under it the mail from those addresses and from its contacts in DAC's mailboxes, a
 * row each, newest first. Only who may change Cons has the tab; a mail opens in "Berichten › Mail" for whoever may read
 * its mailbox.
 *
 * "Adres" opens a dialog with the addresses and whole domains, one per line; they are saved in lower case, as the
 * database keeps them, and each once.
 */
const ConventionMail = ({ convention }: ConventionMailProps) => {
	const changeAddresses = useChangeConventionMailAddresses();
	// What is typed in "Adres"; the dialog is open while it is here.
	const [typedAddresses, setTypedAddresses] = useState<string>();
	const { id, name } = convention.convention;
	const addresses = convention.mailAddresses;

	const handleSave = (typed: string) => {
		const lines = splitLines(typed).map((line) => line.toLowerCase());

		changeAddresses.mutate({
			conventionId: id,
			addresses: [...new Set(lines)],
		}, {
			onSuccess: () => setTypedAddresses(undefined),
		});
	};

	return (
		<Stack className="convention-mail">
			<div className="convention-mail-addresses">
				<p className="body is-small convention-mail-addresses-text">
					{addresses.length > 0 ? 'Mail van deze adressen komt hier ook' : 'Nog geen adressen: hier komt de mail van de contacten.'}
				</p>
				<div className="convention-mail-addresses-tags">
					{addresses.map((address) => (
						<Tag
							key={address}
							value={address}
						/>
					))}
					<Button
						value="Adres"
						icon="plus"
						variant="text"
						onClick={() => setTypedAddresses(addresses.join('\n'))}
					/>
				</div>
			</div>

			{convention.mail.length === 0 && (
				<EmptyState
					icon="mail"
					text="Nog geen mail van deze adressen."
				/>
			)}

			{convention.mail.length > 0 && (
				<ul>
					{convention.mail.map(({ key, ...item }) => (
						<ListItem
							key={key}
							{...item}
						/>
					))}
				</ul>
			)}

			<Hint
				icon="mail"
				text="Openen gaat in Berichten. Wie de mailbox niet houdt, ziet alleen het onderwerp."
			/>

			{typedAddresses !== undefined && (
				<Modal
					open
					onClose={() => setTypedAddresses(undefined)}
					title="Adressen voor Mail"
					text={`Mail van deze adressen komt onder Mail van ${name}, net als mail van de contacten.`}
					confirmLabel="Opslaan"
					isConfirmPending={changeAddresses.isPending}
					onConfirm={() => handleSave(typedAddresses)}
				>
					<Field
						label="Adressen en domeinen, één per regel"
						description="Een heel domein begint met @, zoals @jaarbeurs.nl. Tot 20 regels."
					>
						<TextArea
							rows={5}
							value={typedAddresses}
							onValueChange={setTypedAddresses}
						/>
					</Field>
				</Modal>
			)}
		</Stack>
	);
};

export default ConventionMail;
