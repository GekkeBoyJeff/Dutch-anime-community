import { buildPhoneUrl } from '@/lib/buildPhoneUrl';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Modal from '@/materials/components/Modal/Modal';
import type { ConventionContact } from '@/modules/cons/data/conventions';
import ConventionContactFacts from '@/modules/cons/pages/ConventionPage/ConventionContactFacts/ConventionContactFacts';

export type ConventionContactSheetProps = {
	// The person at the con, as the convention's page loaded them.
	contact: ConventionContact;
	// Closes the dialog: back to the tab it was opened from.
	onClose: () => void;
};

// Their role and who they work for: "Programma en panels · Dutch Comic Con".
export const formatContactLine = (contact: ConventionContact): string => [contact.role, contact.organisation].filter(Boolean).join(' · ');

// "Bellen" first, and "Mailen", for the ways they can be reached: in the dialog, and on a phone in the page's header.
export const buildContactActions = (contact: ConventionContact): ButtonProps[] => {
	const actions: ButtonProps[] = [];

	if (contact.phone) {
		actions.push({
			value: 'Bellen',
			url: buildPhoneUrl(contact.phone),
			icon: 'phone',
		});
	}

	if (contact.email) {
		actions.push({
			value: 'Mailen',
			url: `mailto:${contact.email}`,
			icon: 'mail',
			variant: contact.phone ? 'outline' : undefined,
		});
	}

	return actions;
};

/**
 * ConventionContactSheet is one person at a con in a dialog over the convention's page, from a tablet up: their
 * letters, name, role and organisation, "Bellen" and "Mailen" first, then everything that is known about them. On a
 * phone the page shows them itself.
 *
 * The dialog has no buttons of its own: "Bellen" and "Mailen" act by themselves, and it closes with its cross.
 */
const ConventionContactSheet = ({
	contact,
	onClose,
}: ConventionContactSheetProps) => (
	<Modal
		open
		onClose={onClose}
		avatar={{ name: contact.name }}
		title={contact.name}
		text={formatContactLine(contact)}
		className="convention-contact-sheet"
	>
		{(contact.phone || contact.email) && (
			<div className="convention-contact-sheet-actions">
				{buildContactActions(contact).map((action) => (
					<Button
						key={action.value}
						{...action}
						isWide
					/>
				))}
			</div>
		)}
		<ConventionContactFacts contact={contact} />
	</Modal>
);

export default ConventionContactSheet;
