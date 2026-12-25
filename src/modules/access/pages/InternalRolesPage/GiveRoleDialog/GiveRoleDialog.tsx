import { useState } from 'react';

import { INTERNAL_ROLES, RANK_LABELS } from '@/lib/ranksAndRoles';
import type { InternalRole } from '@/lib/ranksAndRoles';
import Alert from '@/materials/basics/Alert/Alert';
import Modal from '@/materials/components/Modal/Modal';
import SearchChoice from '@/materials/dashboard/SearchChoice/SearchChoice';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import { useGiveRole } from '@/modules/access/data/internalRoleHolders';
import { memberWithAccountSearchQuery } from '@/modules/members/data/memberSearches';
import { useMemberSearch } from '@/modules/members/hooks/useMemberSearch';

export type GiveRoleDialogProps = {
	// The role already chosen when the dialog opens, from a role's own panel.
	initialRole?: InternalRole;
	// Whether the viewer is the Oyabun: only the Oyabun gives "Web-developer".
	isOyabun: boolean;
	// Closes the dialog: without giving a role, or once the role is given.
	onClose: () => void;
};

/**
 * GiveRoleDialog is "Beheer › Interne rollen › Rol geven": find a member by name and give them "Redacteur",
 * "Penningmeester" or (for the Oyabun) "Web-developer". The database checks the same rules (RLS on
 * `member_internal_roles`), logs the step and sends the member a notification. The dialog gives the role itself
 * (useGiveRole) and closes once that is done.
 */
const GiveRoleDialog = ({
	initialRole,
	isOyabun,
	onClose,
}: GiveRoleDialogProps) => {
	const giveRole = useGiveRole();
	// While the role is being given the dialog stays open: closed and opened again, a second press would send "Rol
	// geven" a second time.
	const handleClose = () => {
		if (!giveRole.isPending) {
			onClose();
		}
	};
	const search = useMemberSearch(memberWithAccountSearchQuery, (person) => ({
		value: String(person.id),
		label: person.name,
		description: RANK_LABELS[person.rank],
	}));
	const [role, setRole] = useState<InternalRole | undefined>(initialRole);

	const handleConfirm = () => {
		if (!search.chosen || !role) {
			return;
		}

		giveRole.mutate({
			member: search.chosen,
			role,
		}, { onSuccess: onClose });
	};

	return (
		<Modal
			open
			onClose={handleClose}
			title="Interne rol geven"
			text="Je geeft een rol hier, niet in Discord. Het gaat meteen in."
			confirmLabel="Rol geven"
			isConfirmDisabled={!search.chosen || !role}
			isConfirmPending={giveRole.isPending}
			onConfirm={handleConfirm}
		>
			<SearchChoice
				label="Wie"
				placeholder="Zoek op naam of Discord-naam"
				{...search.field}
			/>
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
					tone="warning"
					text="Een web-developer voegt pagina’s toe en haalt ze weg, en keurt wat de redactie verandert goed. Geef het alleen aan wie de site echt bouwt."
				/>
			)}
		</Modal>
	);
};

export default GiveRoleDialog;
