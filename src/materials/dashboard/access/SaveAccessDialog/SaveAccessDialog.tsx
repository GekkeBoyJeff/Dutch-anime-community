// SaveAccessDialog is the dialog before "Opslaan" on "Beheer › Rollen": every change of the access table, with who it
// affects (how many, and the first few faces). The page loads who each change affects before it opens the dialog, and
// saves the changes (useSaveAccess).

import type { AccessCell, AffectedMembers } from '@/data/access/access';
import { ACCESS_LABELS } from '@/lib/access/internalRoles';
import type { Access } from '@/lib/dashboardModules';
import { MODULES } from '@/lib/dashboardModules';
import Icon from '@/materials/basics/Icon/Icon';
import AvatarStack from '@/materials/components/AvatarStack/AvatarStack';
import Modal from '@/materials/components/Modal/Modal';

// One change waiting in the dialog: the cell, its name there ("Yakuza · Geld"), the access it gets and who it affects.
export type AccessChange = {
	// The cell of the access table that changes, with the access it has now.
	cell: AccessCell;
	// The cell's name in the dialog: the column and the module, "Yakuza · Geld".
	name: string;
	// The access the cell gets.
	to: Access;
	// Who the change affects: how many, and the first few faces.
	affected: AffectedMembers;
};

export type SaveAccessDialogProps = {
	// The changes waiting to be saved. Defaults to none: the dialog is closed.
	items?: AccessChange[];
	// Turns "Opslaan" off while the changes are saved.
	isPending: boolean;
	// Closes the dialog without saving.
	onClose: () => void;
	// Saves every change in the dialog.
	onConfirm: () => void;
};

// "3 mensen", "1 persoon", "Nu niemand".
const formatPeopleCount = (count: number): string => {
	if (count === 0) {
		return 'Nu niemand';
	}

	return count === 1 ? '1 persoon' : `${count} mensen`;
};

const SaveAccessDialog = ({
	items,
	isPending,
	onClose,
	onConfirm,
}: SaveAccessDialogProps) => (
	<Modal
		open={items !== undefined}
		onClose={onClose}
		title="Toegang aanpassen?"
		text="Het gaat meteen in. Niemand hoeft opnieuw in te loggen."
		confirmLabel="Opslaan"
		isConfirmDisabled={isPending}
		onConfirm={onConfirm}
		className="save-access-dialog"
	>
		<ul className="save-access-dialog-list">
			{(items ?? []).map((change) => (
				<li
					key={change.cell.id}
					className="save-access-dialog-row"
				>
					<div className="save-access-dialog-change">
						<span className="save-access-dialog-tile">
							<Icon name={MODULES.find((module) => module.key === change.cell.module)?.icon ?? 'sliders'} />
						</span>
						<div>
							<p className="body">{change.name}</p>
							<p className="body is-small save-access-dialog-access">
								{`${ACCESS_LABELS[change.cell.access]} wordt ${ACCESS_LABELS[change.to]}`}
							</p>
						</div>
					</div>
					<AvatarStack
						items={change.affected.people}
						value={formatPeopleCount(change.affected.count)}
					/>
				</li>
			))}
		</ul>
	</Modal>
);

export default SaveAccessDialog;
