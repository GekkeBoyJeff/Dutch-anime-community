// GiveRoleDialog is "Beheer › Interne rollen › Rol geven": find a member by name and give them "Redacteur",
// "Penningmeester" or (for the Oyabun) "Web-developer". The database checks the same rules (RLS on
// member_internal_roles), logs the step and sends the member a notification; this dialog only asks, and the page gives
// the role (useGiveRole).

import { useState } from 'react';

import { memberWithAccountSearchQuery } from '@/data/members/memberSearches';
import type { FoundMember } from '@/data/members/memberSearches';
import { useMemberSearch } from '@/hooks/members/useMemberSearch';
import type { InternalRole } from '@/lib/access/internalRoles';
import { INTERNAL_ROLES } from '@/lib/access/internalRoles';
import { RANK_LABELS } from '@/lib/dashboardModules';
import Alert from '@/materials/basics/Alert/Alert';
import Modal from '@/materials/components/Modal/Modal';
import MemberSearch from '@/materials/dashboard/MemberSearch/MemberSearch';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';

// A role to give: to whom, as the dialog found them, and which role.
export type RoleGrant = {
	member: FoundMember;
	role: InternalRole;
};

export type GiveRoleDialogProps = {
	// The role already chosen when the dialog opens, from a role's own panel. Defaults to none.
	initialRole?: InternalRole;
	// Whether the viewer is the Oyabun: only the Oyabun gives "Web-developer".
	isOyabun: boolean;
	// Shows a spinner on "Rol geven" while the role is given.
	isPending: boolean;
	// Closes the dialog without giving a role.
	onClose: () => void;
	// Gives the chosen member the chosen role.
	onConfirm: (grant: RoleGrant) => void;
};

const GiveRoleDialog = ({
	initialRole,
	isOyabun,
	isPending,
	onClose,
	onConfirm,
}: GiveRoleDialogProps) => {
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

		onConfirm({
			member: search.chosen,
			role,
		});
	};

	return (
		<Modal
			open
			onClose={onClose}
			title="Interne rol geven"
			text="Je geeft een rol hier, niet in Discord. Het gaat meteen in."
			confirmLabel="Rol geven"
			isConfirmDisabled={!search.chosen || !role}
			isConfirmPending={isPending}
			onConfirm={handleConfirm}
		>
			<MemberSearch
				label="Wie"
				placeholder="Zoek op naam of Discord-naam"
				query={search.query}
				items={search.items}
				value={search.chosenId}
				status={search.status}
				onQueryChange={search.changeQuery}
				onValueChange={search.choose}
				onRetry={search.retry}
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
					variant="warning"
					value="Een web-developer voegt pagina’s toe en haalt ze weg, en keurt wat de redactie verandert goed. Geef het alleen aan wie de site echt bouwt."
				/>
			)}
		</Modal>
	);
};

export default GiveRoleDialog;
