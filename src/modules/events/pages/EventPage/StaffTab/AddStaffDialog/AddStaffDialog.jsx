import { useState } from 'react';

import Modal from '@/materials/components/Modal/Modal';
import SearchChoice from '@/materials/dashboard/SearchChoice/SearchChoice';
import { hostSearchQuery } from '@/modules/members/data/memberSearches';
import { useMemberSearch } from '@/modules/members/hooks/useMemberSearch';

// The value of the choice that adds the typed name as someone without an account.
const NAME_CHOICE = 'name';

/**
 * AddStaffDialog is the dialog "Staff toevoegen" of a con: one search for a member by name, or the typed name as
 * someone without an account. It only picks the person; the form or the "Staff" tab that opens it decides when they are
 * saved.
 *
 * One search: a member found by name, or the typed name as someone without an account, the last choice under the
 * members. Only a member gets a notification and picks their own blocks.
 */
const AddStaffDialog = ({
	// Whether the dialog is open.
	open,
	// The members already on the staff; they show as "Staat al in de staff" and cannot be picked again.
	takenMemberIds,
	// Whether the person is being saved: "Toevoegen" shows a spinner then.
	isPending,
	// Called when it closes.
	onClose,
	// Called with the person picked under "Toevoegen"; whoever opened the dialog adds them and closes it. It returns the
	// save, which keeps the dialog open while it runs.
	onConfirm,
}) => {
	const search = useMemberSearch(hostSearchQuery, (person) => ({
		value: String(person.memberId),
		label: person.name,
		description: takenMemberIds.includes(person.memberId) ? 'Staat al in de staff' : undefined,
		disabled: takenMemberIds.includes(person.memberId),
	}));
	const [isNameChosen, setIsNameChosen] = useState(false);
	const [wasOpen, setWasOpen] = useState(open);
	const typedName = search.field.query.trim();

	// Once the dialog closes, the search and the choice start empty for the next time. Setting state during the render,
	// when `open` changed, is React's way to follow a new value without an extra effect.
	if (open !== wasOpen) {
		setWasOpen(open);

		if (!open) {
			search.field.onQueryChange('');
			setIsNameChosen(false);
		}
	}

	const items = typedName
		? [
			...search.field.items,
			{
				value: NAME_CHOICE,
				label: `“${typedName}” toevoegen zonder account`,
				description: 'Voor iemand zonder account, zoals een vriend van de stand. Krijgt geen melding: jij zet hem in het rooster.',
			},
		]
		: search.field.items;
	let chosenName;
	let text = 'Zoek een lid, of typ de naam van iemand zonder account.';

	if (isNameChosen && typedName) {
		chosenName = typedName;
		text = `${typedName} staat zonder account in de staff. Jij zet hem in het rooster.`;
	} else if (search.chosen) {
		chosenName = search.chosen.name;
		text = `${search.chosen.name} krijgt een melding.`;
	}

	const handleConfirm = () => {
		if (isNameChosen && typedName) {
			return onConfirm({ name: typedName });
		}

		if (search.chosen) {
			return onConfirm(search.chosen);
		}
	};

	return (
		<Modal
			open={open}
			onClose={onClose}
			title="Staff toevoegen"
			text={text}
			confirmLabel={chosenName ? `${chosenName} toevoegen` : 'Toevoegen'}
			isConfirmDisabled={!chosenName}
			isConfirmPending={isPending}
			onConfirm={handleConfirm}
		>
			<SearchChoice
				label="Leden"
				placeholder="Zoek een lid, of typ een naam"
				{...search.field}
				items={items}
				value={isNameChosen ? NAME_CHOICE : search.field.value}
				onQueryChange={(query) => {
					search.field.onQueryChange(query);
					setIsNameChosen(false);
				}}
				onValueChange={(value) => {
					setIsNameChosen(value === NAME_CHOICE);
					search.field.onValueChange(value === NAME_CHOICE ? undefined : value);
				}}
			/>
		</Modal>
	);
};

export default AddStaffDialog;
