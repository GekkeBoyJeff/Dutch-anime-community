'use client';

// 'use client' makes this dialog also run in the browser: it searches members as you type and keeps the choice in
// state.

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { RANK_LABELS } from '@/lib/dashboardModules';
import type { InternalRole } from '@/lib/internalRoles';
import { INTERNAL_ROLES } from '@/lib/internalRoles';
import Alert from '@/materials/basics/Alert/Alert';
import InlineError from '@/materials/components/InlineError/InlineError';
import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import TextInput from '@/materials/forms/TextInput/TextInput';

import { memberWithAccountSearchQuery } from '../_data/searchMembersWithAccount';
import type { RoleGrant } from '../_data/useGiveRole';

// "Beheer › Interne rollen › Rol geven": find a member by name and give them "Redacteur", "Penningmeester" or (for the
// Oyabun) "Web-developer". The database checks the same rules (RLS on member_internal_roles), logs the step and sends
// the member a notification; this dialog only asks, and the page gives the role (useGiveRole).

type GiveRoleDialogProps = {
	// The role chosen when the dialog opens, from a role's own panel. Defaults to none.
	initialRole?: InternalRole;
	// Whether the viewer is the Oyabun: only the Oyabun gives "Web-developer".
	isOyabun: boolean;
	// Whether the role is being given: the button in the dialog is off then.
	isPending: boolean;
	// Called when the dialog wants to close.
	onClose: () => void;
	// Called with the member and the role once it is confirmed; the page gives the role.
	onConfirm: (grant: RoleGrant) => void;
};

const GiveRoleDialog = ({
	initialRole,
	isOyabun,
	isPending,
	onClose,
	onConfirm,
}: GiveRoleDialogProps) => {
	const [query, setQuery] = useState('');
	// Waits a moment after the last key, so typing a name is one search, not one per letter.
	const search = useDebouncedValue(query, 250);
	const found = useQuery(memberWithAccountSearchQuery(search));
	const results = found.data ?? [];
	const [chosenId, setChosenId] = useState<string>();
	const [role, setRole] = useState<InternalRole | undefined>(initialRole);
	const chosen = results.find((person) => String(person.id) === chosenId);

	const handleConfirm = () => {
		if (!chosen || !role) {
			return;
		}

		onConfirm({
			member: chosen,
			role,
		});
	};

	return (
		<Modal
			open
			onOpenChange={(isOpen) => {
				if (!isOpen) {
					onClose();
				}
			}}
			title="Interne rol geven"
			text="Je geeft een rol hier, niet in Discord. Het gaat meteen in."
			confirmLabel="Rol geven"
			isConfirmDisabled={!chosen || !role || isPending}
			onConfirm={handleConfirm}
		>
			<Field label="Wie">
				<TextInput
					type="search"
					size="small"
					icon="search"
					placeholder="Zoek op naam of Discord-naam"
					value={query}
					onChange={(change) => setQuery(change.target.value)}
				/>
			</Field>
			{found.isError && (
				<InlineError
					text="De leden zijn niet geladen."
					onRetry={() => found.refetch()}
				/>
			)}
			{results.length > 0 && (
				<RadioGroup
					variant="card"
					ariaLabel="Wie"
					items={results.map((person) => ({
						value: String(person.id),
						label: person.name,
						description: RANK_LABELS[person.rank],
					}))}
					value={chosenId ?? ''}
					onValueChange={setChosenId}
				/>
			)}
			<RadioGroup
				variant="card"
				columns={3}
				ariaLabel="Welke rol"
				items={INTERNAL_ROLES.map((entry) => {
					// "Web-developer" adds and removes site pages, so only the Oyabun gives it; for anyone else it
					// shows locked. The database refuses it from anyone else as well.
					const isLocked = entry.key === 'web_developer' && !isOyabun;

					return {
						value: entry.key,
						label: entry.label,
						description: isLocked ? 'Alleen de oyabun' : entry.short,
						icon: isLocked ? 'lock' : entry.icon,
						disabled: isLocked,
					};
				})}
				value={role ?? ''}
				onValueChange={(value) => setRole(value as InternalRole)}
			/>
			{role === 'web_developer' && (
				<Alert
					variant="warning"
					value="Een web-developer voegt pagina’s toe en haalt ze weg, en keurt wat de redactie verandert goed. Geef het alleen aan wie de site echt bouwt."
				/>
			)}
		</Modal>
	);
};

export default GiveRoleDialog;
