// DeleteConventionDialog is the dialog "… verwijderen?" on a convention: what stays (its editions under Evenementen, the
// mail in Berichten) and what goes (its contacts, what was agreed, Praktisch and its documents), each a sentence beside
// an icon in the colour of staying or going, unlocked by typing its name. This dialog only asks; the page removes the
// convention.

import { useState } from 'react';

import type { LoadedConvention } from '@/data/cons/conventions';
import { classNames } from '@/lib/classNames';
import { formatList } from '@/lib/formatList';
import type { IconName } from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import TextInput from '@/materials/forms/TextInput/TextInput';

export type DeleteConventionDialogProps = {
	// The convention to remove, with its editions and contacts, which the dialog counts.
	convention: LoadedConvention;
	// Shows a spinner on "Verwijderen" while the convention is removed.
	isPending: boolean;
	// Closes the dialog without removing anything.
	onClose: () => void;
	// Removes the convention, once its name is typed.
	onConfirm: () => void;
};

// One thing that happens to what the convention holds: its icon, whether it goes or stays, and its sentence, which
// starts with the words in bold.
type DeleteConventionPoint = {
	icon: IconName;
	isGone: boolean;
	// The bold start: "De 9 edities blijven".
	lead: string;
	// The rest of the sentence: "onder Evenementen, …".
	text: string;
};

// "de 3 contacten, wat er is afgesproken, Praktisch en de documenten.": what goes with the convention. The documents
// are not counted: those of a draft edition go too, and a member without edit access to Evenementen does not see them,
// so a count could say less goes than does.
const describeWhatGoes = (contactCount: number): string => {
	const parts = ['wat er is afgesproken', 'Praktisch', 'de documenten'];

	if (contactCount === 1) {
		parts.unshift('het contact');
	}

	if (contactCount > 1) {
		parts.unshift(`de ${contactCount} contacten`);
	}

	return `${formatList(parts)}.`;
};

// What stays and what goes, in the order the dialog lists them; the editions only when there are any.
const getPoints = (convention: LoadedConvention): DeleteConventionPoint[] => {
	const editionCount = convention.editions.length;
	const points: DeleteConventionPoint[] = [];

	if (editionCount > 0) {
		points.push({
			icon: 'calendar',
			isGone: false,
			lead: editionCount === 1 ? 'De editie blijft' : `De ${editionCount} edities blijven`,
			text: 'onder Evenementen, met hun staff, rooster en aanmeldingen. Ze hebben daarna geen conventie.',
		});
	}

	points.push(
		{
			icon: 'trash',
			isGone: true,
			lead: 'Dit gaat weg:',
			text: describeWhatGoes(convention.people.length),
		},
		{
			icon: 'mail',
			isGone: false,
			lead: 'De mail blijft',
			text: 'in Berichten. Alleen het tabblad Mail verdwijnt.',
		},
	);

	return points;
};

// Typing the name makes sure nobody removes a convention by a slip; its capitals do not matter, as the database keeps
// one convention per name whatever its capitals.
const DeleteConventionDialog = ({
	convention,
	isPending,
	onClose,
	onConfirm,
}: DeleteConventionDialogProps) => {
	const [typed, setTyped] = useState('');
	const { name } = convention.convention;
	const isNameTyped = typed.trim().toLowerCase() === name.toLowerCase();

	return (
		<Modal
			open
			onClose={onClose}
			variant="danger"
			title={`${name} verwijderen?`}
			text="Dit kan niet terug."
			confirmLabel="Verwijderen"
			isConfirmDisabled={!isNameTyped}
			isConfirmPending={isPending}
			onConfirm={onConfirm}
			className="delete-convention-dialog"
		>
			<ul className="delete-convention-dialog-points">
				{getPoints(convention).map((point) => (
					<li
						key={point.lead}
						className="delete-convention-dialog-point"
					>
						<IconMark
							icon={point.icon}
							size="s"
							tone={point.isGone ? 'red' : 'green'}
							shape="square"
						/>
						<p className="delete-convention-dialog-text">
							<strong className="delete-convention-dialog-lead">{point.lead}</strong>
							{` ${point.text}`}
						</p>
					</li>
				))}
			</ul>
			<Field
				label={`Typ ${name} om te bevestigen`}
				labelEmphasis={name}
			>
				<TextInput
					value={typed}
					autoComplete="off"
					onChange={(change) => setTyped(change.target.value)}
				/>
			</Field>
		</Modal>
	);
};

export default DeleteConventionDialog;
