'use client';

// 'use client' makes this dialog also run in the browser: it keeps the search and the picked person in state.

import { useState } from 'react';

import { getSupabase } from '@/lib/supabase';
import Modal from '@/materials/components/Modal/Modal';
import Hint from '@/materials/dashboard/Hint/Hint';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import Field from '@/materials/forms/Field/Field';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import TextInput from '@/materials/forms/TextInput/TextInput';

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
	// Called when it opens or closes.
	onOpenChange: (open: boolean) => void;
	// The members already on the staff; they show as "Staat al in de staff" and cannot be picked again.
	takenMemberIds: number[];
	// Called with the person picked under "Toevoegen". The dialog closes itself afterwards.
	onAdd: (person: PickedStaff) => void;
};

const AddStaffDialog = ({
	open,
	onOpenChange,
	takenMemberIds,
	onAdd,
}: AddStaffDialogProps) => {
	const [mode, setMode] = useState<'member' | 'name'>('member');
	const [search, setSearch] = useState('');
	const [found, setFound] = useState<PickedStaff[]>([]);
	const [chosenId, setChosenId] = useState<string>();
	const [newName, setNewName] = useState('');
	const chosen = found.find((person) => String(person.memberId) === chosenId);

	// Looks up members by name while typing. search_hosts only answers the event team.
	const handleSearch = async (text: string) => {
		setSearch(text);
		setChosenId(undefined);

		if (text.trim().length < 2) {
			setFound([]);
			return;
		}

		const { data, error } = await getSupabase().rpc('search_hosts', { search: text });

		if (error) {
			return;
		}

		setFound(data.map((member) => ({
			memberId: member.member_id,
			name: member.name,
			avatarUrl: member.avatar_url ?? undefined,
		})));
	};

	const handleOpenChange = (isOpen: boolean) => {
		onOpenChange(isOpen);

		if (!isOpen) {
			setSearch('');
			setFound([]);
			setChosenId(undefined);
			setNewName('');
		}
	};

	const handleAdd = () => {
		if (mode === 'member' && chosen) {
			onAdd(chosen);
		}

		if (mode === 'name' && newName.trim()) {
			onAdd({ name: newName.trim() });
		}

		handleOpenChange(false);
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
			isConfirmDisabled={mode === 'member' ? !chosen : !newName.trim()}
			onConfirm={handleAdd}
			content={(
				<div className="con-staff-dialog">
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
									value={search}
									onChange={(change) => handleSearch(change.target.value)}
								/>
							</Field>
							{found.length > 0 && (
								<RadioGroup
									variant="card"
									ariaLabel="Gevonden leden"
									value={chosenId ?? ''}
									onValueChange={setChosenId}
									options={found.map((person) => ({
										value: String(person.memberId),
										label: person.name,
										description: takenMemberIds.includes(person.memberId ?? 0) ? 'Staat al in de staff' : undefined,
										disabled: takenMemberIds.includes(person.memberId ?? 0),
									}))}
								/>
							)}
							{search.trim().length >= 2 && found.length === 0 && <p className="body is-small">Niemand gevonden.</p>}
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
				</div>
			)}
		/>
	);
};

export default AddStaffDialog;
