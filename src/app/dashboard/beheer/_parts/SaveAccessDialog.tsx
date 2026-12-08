import type { Access } from '@/lib/dashboardModules';
import { MODULES } from '@/lib/dashboardModules';
import { ACCESS_LABELS } from '@/lib/internalRoles';
import Icon from '@/materials/basics/Icon/Icon';
import AvatarStack from '@/materials/components/AvatarStack/AvatarStack';
import Modal from '@/materials/components/Modal/Modal';

import type { AccessCell } from '../_data/loadAccessCells';
import type { AffectedMembers } from '../_data/loadAffectedMembers';

// The dialog before "Opslaan" on "Beheer › Rollen": every change of the access table, with who it affects (how many,
// and the first few faces). The page loads who each change affects before it opens the dialog, and saves the changes
// (useSaveAccess).

// One change waiting in the dialog: the cell, its name there ("Yakuza · Geld"), the access it gets and who it affects.
export type AccessChange = {
	cell: AccessCell;
	name: string;
	to: Access;
	affected: AffectedMembers;
};

type SaveAccessDialogProps = {
	// The changes waiting to be saved; none while the dialog is closed.
	items?: AccessChange[];
	// Whether the changes are being saved: the button in the dialog is off then.
	isPending: boolean;
	// Called when the dialog closes without saving.
	onClose: () => void;
	// Called when the changes are confirmed; the page saves them.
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
		onOpenChange={(isOpen) => {
			if (!isOpen) {
				onClose();
			}
		}}
		title="Toegang aanpassen?"
		text="Het gaat meteen in. Niemand hoeft opnieuw in te loggen."
		confirmLabel="Opslaan"
		isConfirmDisabled={isPending}
		onConfirm={onConfirm}
	>
		<ul className="roles-changes">
			{(items ?? []).map((change) => (
				<li
					key={change.cell.id}
					className="roles-changes-row"
				>
					<div className="roles-change">
						<span className="manage-tile">
							<Icon name={MODULES.find((module) => module.key === change.cell.module)?.icon ?? 'sliders'} />
						</span>
						<div>
							<p className="body">{change.name}</p>
							<p className="body is-small manage-quiet">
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
