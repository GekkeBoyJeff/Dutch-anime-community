// SaveAccessDialog is the question before "Opslaan" on a role's page in "Beheer › Rollen": per changed module what the
// role gets or loses, how many people that reaches with a few of their faces, and who keeps what is taken away through
// another role, then that it works at once. The page loads who each change affects before it opens the dialog, and
// saves the changes (useSaveAccess).

import type { AccessCell, AffectedMembers } from '@/data/access/access';
import { ACCESS_LABELS } from '@/lib/access/internalRoles';
import { ACCESS_ORDER, getModuleLabel } from '@/lib/dashboardModules';
import type { Access } from '@/lib/dashboardModules';
import { formatList } from '@/lib/formatList';
import AvatarStack from '@/materials/components/AvatarStack/AvatarStack';
import Modal from '@/materials/components/Modal/Modal';

// One change waiting in the dialog: the cell, the role's name, the access it gets and who it affects.
export type AccessChange = {
	// The cell of the access table that changes, with the access it has now.
	cell: AccessCell;
	// The name of the rank or internal role the cell belongs to ("Yakuza").
	name: string;
	// The access the cell gets.
	to: Access;
	// Who the change affects: how many, the first few faces, and who keeps what is taken away.
	affected: AffectedMembers;
};

// A member who keeps what a change takes away, through another rank or role.
export type AccessKeeper = {
	// Their name ("Name Surname").
	name: string;
	// The ranks or roles that still give it ("Redacteur").
	via: string[];
	// The access they keep: all that is taken away, or only "Lezen".
	access: Access;
};

export type SaveAccessDialogProps = {
	// The changes waiting to be saved. Defaults to none: the dialog is closed.
	items?: AccessChange[];
	// Shows a spinner on the main button while the changes are saved.
	isPending: boolean;
	// Closes the dialog without saving.
	onClose: () => void;
	// Saves every change in the dialog.
	onConfirm: () => void;
};

const COUNT_FORMAT = new Intl.NumberFormat('nl-NL');

const isLowered = (change: AccessChange): boolean => ACCESS_ORDER.indexOf(change.to) < ACCESS_ORDER.indexOf(change.cell.access);

// An access level inside a sentence: "Bewerken", "Lezen", or "geen toegang".
const getLevelWord = (access: Access): string => (access === 'none' ? 'geen toegang' : ACCESS_LABELS[access]);

// How many people a change reaches, and what that does for them: "3 mensen kunnen Inhoud dan bewerken", "1 persoon
// ziet Evenementen niet meer".
const describeReach = (change: AccessChange, moduleLabel: string): string => {
	const { count } = change.affected;

	if (count === 0) {
		return 'Dit raakt nu niemand';
	}

	const isOne = count === 1;
	const people = isOne ? '1 persoon' : `${COUNT_FORMAT.format(count)} mensen`;
	const can = isOne ? 'kan' : 'kunnen';

	if (change.to === 'none') {
		const see = isOne ? 'ziet' : 'zien';

		return `${people} ${see} ${moduleLabel} niet meer`;
	}

	if (isLowered(change)) {
		return `${people} ${can} ${moduleLabel} niet meer bewerken`;
	}

	if (change.to === 'edit') {
		return `${people} ${can} ${moduleLabel} dan bewerken`;
	}

	return `${people} ${can} ${moduleLabel} dan lezen`;
};

// Who keeps what a change takes away: "Name Surname houdt het, via Redacteur." for each of them.
const describeKept = (change: AccessChange): string => change.affected.kept
	.map((keeper) => {
		const isAll = ACCESS_ORDER.indexOf(keeper.access) >= ACCESS_ORDER.indexOf(change.cell.access);
		const kept = isAll ? 'het' : ACCESS_LABELS[keeper.access];

		return `${keeper.name} houdt ${kept}, via ${formatList(keeper.via)}.`;
	})
	.join(' ');

type ChangeSentenceProps = {
	// The change to say in words.
	change: AccessChange;
	// The module's name ("Inhoud").
	moduleLabel: string;
};

// What the role gets or loses: "Yakuza krijgt Bewerken op Inhoud, in plaats van Lezen.", "Stand-staff verliest Lezen op
// Evenementen.", or "Yakuza verliest Bewerken op Inhoud en houdt Lezen."
const ChangeSentence = ({
	change,
	moduleLabel,
}: ChangeSentenceProps) => {
	const from = change.cell.access;

	if (!isLowered(change)) {
		return (
			<p className="body save-access-dialog-change">
				{`${change.name} krijgt `}
				<strong className="save-access-dialog-level">{ACCESS_LABELS[change.to]}</strong>
				{` op ${moduleLabel}, in plaats van ${getLevelWord(from)}.`}
			</p>
		);
	}

	return (
		<p className="body save-access-dialog-change">
			{`${change.name} verliest `}
			<strong className="save-access-dialog-level">{ACCESS_LABELS[from]}</strong>
			{change.to === 'none' ? ` op ${moduleLabel}.` : ` op ${moduleLabel} en houdt ${ACCESS_LABELS[change.to]}.`}
		</p>
	);
};

// The title and main button: taking away when every change takes access away, red, or a change otherwise.
const TAKING_AWAY = {
	title: 'Toegang afnemen?',
	variant: 'danger',
	confirmLabel: 'Afnemen',
} as const;

const CHANGING = {
	title: 'Toegang aanpassen?',
	variant: 'default',
	confirmLabel: 'Opslaan',
} as const;

const SaveAccessDialog = ({
	items,
	isPending,
	onClose,
	onConfirm,
}: SaveAccessDialogProps) => {
	const changes = items ?? [];
	const isTakingAway = changes.length > 0 && changes.every(isLowered);

	return (
		<Modal
			{...(isTakingAway ? TAKING_AWAY : CHANGING)}
			open={items !== undefined}
			onClose={onClose}
			isConfirmPending={isPending}
			onConfirm={onConfirm}
			className="save-access-dialog"
		>
			<ul className="save-access-dialog-list">
				{changes.map((change) => {
					const moduleLabel = getModuleLabel(change.cell.module);

					return (
						<li
							key={change.cell.id}
							className="save-access-dialog-row"
						>
							<ChangeSentence
								change={change}
								moduleLabel={moduleLabel}
							/>
							<AvatarStack
								items={change.affected.people}
								moreCount={change.affected.count - change.affected.people.length}
								value={describeReach(change, moduleLabel)}
							/>
							{change.affected.kept.length > 0 && (
								<p className="body is-small save-access-dialog-kept">{describeKept(change)}</p>
							)}
						</li>
					);
				})}
			</ul>
			<p className="body is-small save-access-dialog-note">Het gaat meteen in. Niemand hoeft opnieuw in te loggen.</p>
		</Modal>
	);
};

export default SaveAccessDialog;
