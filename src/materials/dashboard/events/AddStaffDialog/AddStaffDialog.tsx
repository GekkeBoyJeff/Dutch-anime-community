// AddStaffDialog is the dialog "Staff toevoegen" of a con: one search for a member by name, or the typed name as someone
// without an account. It only picks the person; the form or the "Staff" tab that opens it decides when they are saved.

import { useState } from 'react';

import { hostSearchQuery } from '@/data/members/memberSearches';
import { useMemberSearch } from '@/hooks/members/useMemberSearch';
import Modal from '@/materials/components/Modal/Modal';
import MemberSearch from '@/materials/dashboard/MemberSearch/MemberSearch';
import type { Enums } from '@/types/database.types';

// Who was picked: a member (with their id) or just a name.
export type PickedStaff = {
	// The member's id; left out for someone without an account.
	memberId?: number;
	// Their name as the dashboard shows it, or the name that was typed.
	name: string;
	// The member's Discord photo, when they have one.
	avatarUrl?: string;
	// The member's rank. Defaults to none: not loaded, or someone without an account.
	rank?: Enums<'member_rank'>;
};

export type AddStaffDialogProps = {
	// Whether the dialog is open.
	open: boolean;
	// The members already on the staff; they show as "Staat al in de staff" and cannot be picked again.
	takenMemberIds: number[];
	// Whether the person is being saved: "Toevoegen" shows a spinner then.
	isPending: boolean;
	// Called when it closes.
	onClose: () => void;
	// Called with the person picked under "Toevoegen"; whoever opened the dialog adds them and closes it.
	onConfirm: (person: PickedStaff) => void;
};

// The value of the choice that adds the typed name as someone without an account.
const NAME_CHOICE = 'name';

// One search: a member found by name, or the typed name as someone without an account, the last choice under the
// members. Only a member gets a notification and picks their own blocks.
const AddStaffDialog = ({
	open,
	takenMemberIds,
	isPending,
	onClose,
	onConfirm,
}: AddStaffDialogProps) => {
	const search = useMemberSearch(hostSearchQuery, (person) => ({
		value: String(person.memberId),
		label: person.name,
		description: takenMemberIds.includes(person.memberId) ? 'Staat al in de staff' : undefined,
		disabled: takenMemberIds.includes(person.memberId),
	}));
	const [isNameChosen, setIsNameChosen] = useState(false);
	const [wasOpen, setWasOpen] = useState(open);
	const typedName = search.query.trim();

	// Once the dialog closes, the search and the choice start empty for the next time. Setting state during the render,
	// when `open` changed, is React's way to follow a new value without an extra effect.
	if (open !== wasOpen) {
		setWasOpen(open);

		if (!open) {
			search.changeQuery('');
			setIsNameChosen(false);
		}
	}

	const items = typedName
		? [
			...search.items,
			{
				value: NAME_CHOICE,
				label: `“${typedName}” toevoegen zonder account`,
				description: 'Voor iemand zonder account, zoals een vriend van de stand. Krijgt geen melding: jij zet hem in het rooster.',
			},
		]
		: search.items;
	let chosenName: string | undefined;
	let text = 'Zoek een lid, of typ de naam van iemand zonder account.';

	if (isNameChosen && typedName) {
		chosenName = typedName;
		text = `${typedName} staat zonder account in de staff. Jij zet hem in het rooster.`;
	} else if (search.chosen) {
		chosenName = search.chosen.name;
		text = `${search.chosen.name} krijgt een melding en kiest daarna zelf zijn blokken.`;
	}

	const handleConfirm = () => {
		if (isNameChosen && typedName) {
			onConfirm({ name: typedName });
			return;
		}

		if (search.chosen) {
			onConfirm(search.chosen);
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
			<MemberSearch
				label="Leden"
				placeholder="Zoek een lid, of typ een naam"
				query={search.query}
				items={items}
				value={isNameChosen ? NAME_CHOICE : search.chosenId}
				status={search.status}
				onQueryChange={(query) => {
					search.changeQuery(query);
					setIsNameChosen(false);
				}}
				onValueChange={(value) => {
					setIsNameChosen(value === NAME_CHOICE);
					search.choose(value === NAME_CHOICE ? undefined : value);
				}}
				onRetry={search.retry}
			/>
		</Modal>
	);
};

export default AddStaffDialog;
