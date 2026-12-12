// AddStaffDialog is the dialog "Staff toevoegen" of a con: a member found by name, or someone without an account as just
// a name. It only picks the person; the form or the "Staff" tab that opens it decides when they are saved.

import { useState } from 'react';

import { hostSearchQuery } from '@/data/members/memberSearches';
import { useMemberSearch } from '@/hooks/members/useMemberSearch';
import Modal from '@/materials/components/Modal/Modal';
import Hint from '@/materials/dashboard/Hint/Hint';
import MemberSearch from '@/materials/dashboard/MemberSearch/MemberSearch';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import Field from '@/materials/forms/Field/Field';
import TextInput from '@/materials/forms/TextInput/TextInput';

// Who was picked: a member (with their id) or just a name.
export type PickedStaff = {
	// The member's id; left out for someone without an account.
	memberId?: number;
	// Their name as the dashboard shows it, or the name that was typed.
	name: string;
	// The member's Discord photo, when they have one.
	avatarUrl?: string;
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

const AddStaffDialog = ({
	open,
	takenMemberIds,
	isPending,
	onClose,
	onConfirm,
}: AddStaffDialogProps) => {
	const [mode, setMode] = useState<'member' | 'name'>('member');
	const search = useMemberSearch(hostSearchQuery, (person) => ({
		value: String(person.memberId),
		label: person.name,
		description: takenMemberIds.includes(person.memberId) ? 'Staat al in de staff' : undefined,
		disabled: takenMemberIds.includes(person.memberId),
	}));
	const [newName, setNewName] = useState('');
	const [wasOpen, setWasOpen] = useState(open);

	// Once the dialog closes, the search, the choice and the name start empty for the next time. Setting state during
	// the render, when `open` changed, is React's way to follow a new value without an extra effect.
	if (open !== wasOpen) {
		setWasOpen(open);

		if (!open) {
			search.changeQuery('');
			setNewName('');
		}
	}

	const handleConfirm = () => {
		if (mode === 'member' && search.chosen) {
			onConfirm(search.chosen);
		}

		if (mode === 'name' && newName.trim()) {
			onConfirm({ name: newName.trim() });
		}
	};

	return (
		<Modal
			open={open}
			onClose={onClose}
			title="Staff toevoegen"
			text={mode === 'member'
				? 'Een lid krijgt een melding en kiest daarna zelf blokken.'
				: 'Iemand zonder account staat als naam in de staff.'}
			confirmLabel="Toevoegen"
			isConfirmDisabled={mode === 'member' ? !search.chosen : !newName.trim()}
			isConfirmPending={isPending}
			onConfirm={handleConfirm}
		>
			<SegmentedControl
				items={[
					{
						value: 'member',
						label: 'Een lid',
					},
					{
						value: 'name',
						label: 'Alleen een naam',
					},
				]}
				value={mode}
				ariaLabel="Wie"
				onValueChange={setMode}
			/>
			{mode === 'member' && (
				<MemberSearch
					label="Wie"
					placeholder="Zoek op naam"
					query={search.query}
					items={search.items}
					value={search.chosenId}
					status={search.status}
					onQueryChange={search.changeQuery}
					onValueChange={search.choose}
					onRetry={search.retry}
				/>
			)}
			{mode === 'name' && (
				<>
					<Field label="Naam">
						<TextInput
							size="small"
							maxLength={60}
							value={newName}
							onChange={(change) => setNewName(change.target.value)}
						/>
					</Field>
					<Hint
						icon="user"
						text="Voor iemand zonder account, zoals een vriend van de stand of iemand van de organisatie. Zo iemand krijgt geen meldingen: jij plant de blokken in het rooster."
					/>
				</>
			)}
		</Modal>
	);
};

export default AddStaffDialog;
