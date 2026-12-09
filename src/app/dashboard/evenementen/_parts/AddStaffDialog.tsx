'use client';

// 'use client' makes this dialog also run in the browser: it searches members as you type and keeps the picked person
// in state.

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import InlineError from '@/materials/components/InlineError/InlineError';
import Modal from '@/materials/components/Modal/Modal';
import Hint from '@/materials/dashboard/Hint/Hint';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import Field from '@/materials/forms/Field/Field';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import TextInput from '@/materials/forms/TextInput/TextInput';

import { hostSearchQuery } from '../_data/searchHosts';

// The dialog "Staff toevoegen" of a con: a member found by name, or someone without an account as just a name. It only
// picks the person; the form or the "Staff" tab that opens it decides when they are saved.

// Who was picked: a member (with their id) or just a name.
export type PickedStaff = {
	// The member's id; left out for someone without an account.
	memberId?: number;
	// Their name as the dashboard shows it, or the name that was typed.
	name: string;
	// The member's Discord photo, when they have one.
	avatarUrl?: string;
};

type AddStaffDialogProps = {
	// Whether the dialog is open.
	open: boolean;
	// The members already on the staff; they show as "Staat al in de staff" and cannot be picked again.
	takenMemberIds: number[];
	// Whether the person is being saved: "Toevoegen" is off then.
	isPending: boolean;
	// Called when the dialog wants to close.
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
	const [query, setQuery] = useState('');
	// What was typed, once typing pauses: the search the choices are loaded for.
	const search = useDebouncedValue(query, 250);
	const found = useQuery(hostSearchQuery(search));
	const results = found.data ?? [];
	const [chosenId, setChosenId] = useState<string>();
	const [newName, setNewName] = useState('');
	const [wasOpen, setWasOpen] = useState(open);
	const chosen = results.find((person) => String(person.memberId) === chosenId);

	// Once the dialog closes, the search, the choice and the name start empty for the next time. Setting state during
	// the render, when `open` changed, is React's way to follow a new value without an extra effect.
	if (open !== wasOpen) {
		setWasOpen(open);

		if (!open) {
			setQuery('');
			setChosenId(undefined);
			setNewName('');
		}
	}

	const handleOpenChange = (isOpen: boolean) => {
		if (!isOpen) {
			onClose();
		}
	};

	const handleSearch = (text: string) => {
		setQuery(text);
		setChosenId(undefined);
	};

	const handleConfirm = () => {
		if (mode === 'member' && chosen) {
			onConfirm(chosen);
		}

		if (mode === 'name' && newName.trim()) {
			onConfirm({ name: newName.trim() });
		}
	};

	return (
		<Modal
			open={open}
			onOpenChange={handleOpenChange}
			title="Staff toevoegen"
			text={mode === 'member'
				? 'Een lid krijgt een melding en kiest daarna zelf blokken.'
				: 'Iemand zonder account staat als naam in de staff.'}
			confirmLabel="Toevoegen"
			isConfirmDisabled={isPending || (mode === 'member' ? !chosen : !newName.trim())}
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
				<>
					<Field label="Wie">
						<TextInput
							size="small"
							icon="search"
							placeholder="Zoek op naam"
							value={query}
							onChange={(change) => handleSearch(change.target.value)}
						/>
					</Field>
					{found.isError && (
						<InlineError
							text="De leden zijn niet geladen."
							onRetry={() => found.refetch()}
						/>
					)}
					{query.trim().length >= 2 && results.length > 0 && (
						<RadioGroup
							variant="card"
							ariaLabel="Gevonden leden"
							value={chosenId ?? ''}
							onValueChange={setChosenId}
							items={results.map((person) => ({
								value: String(person.memberId),
								label: person.name,
								description: takenMemberIds.includes(person.memberId) ? 'Staat al in de staff' : undefined,
								disabled: takenMemberIds.includes(person.memberId),
							}))}
						/>
					)}
					{found.isSuccess && search.trim().length >= 2 && results.length === 0 && <p className="body is-small">Niemand gevonden.</p>}
				</>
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
