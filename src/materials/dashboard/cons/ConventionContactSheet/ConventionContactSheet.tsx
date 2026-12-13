// ConventionContactSheet is one person at a con, opened over the convention's page (a sheet from the bottom on a phone):
// their name with their role and organisation, "Bellen" and "Mailen" first, then everything that is known about them
// and who added them when.

import type { ConventionContact } from '@/data/cons/conventions';
import { buildPhoneUrl } from '@/lib/buildPhoneUrl';
import { formatDate } from '@/lib/formatDates';
import { getFirstName } from '@/lib/members/getFirstName';
import Actions from '@/materials/basics/Actions/Actions';
import type { Action } from '@/materials/basics/Actions/Actions';
import FactList from '@/materials/components/FactList/FactList';
import type { Fact } from '@/materials/components/FactList/FactList';
import Modal from '@/materials/components/Modal/Modal';

export type ConventionContactSheetProps = {
	// The person at the con, as the convention's page loaded them.
	contact: ConventionContact;
	// Closes the sheet: back to the tab it was opened from.
	onClose: () => void;
};

// "Bellen" and "Mailen", for the ways they can be reached.
const buildContactActions = ({ phone, email }: ConventionContact): Action[] => {
	const actions: Action[] = [];

	if (phone) {
		actions.push({
			value: 'Bellen',
			url: buildPhoneUrl(phone),
			icon: 'smartphone',
		});
	}

	if (email) {
		actions.push({
			value: 'Mailen',
			url: `mailto:${email}`,
			variant: 'outline',
			icon: 'mail',
		});
	}

	return actions;
};

// What is known about them, in the order the sheet lists it; what is empty is left out. "Toegevoegd" says who added
// them and when: "Door Name op 3 okt 2026".
const buildContactFacts = (contact: ConventionContact): Fact[] => {
	const added = formatDate(contact.createdAt, 'shortDayWithYear');
	const facts = [
		{
			label: 'Rol bij de con',
			value: contact.role,
		},
		{
			label: 'Organisatie',
			value: contact.organisation,
		},
		{
			label: 'Telefoon',
			value: contact.phone,
		},
		{
			label: 'E-mail',
			value: contact.email,
		},
		{
			label: 'Notitie',
			value: contact.note,
		},
		{
			label: 'Toegevoegd',
			value: contact.addedBy ? `Door ${getFirstName(contact.addedBy.name)} op ${added}` : `Op ${added}`,
		},
	];

	return facts.filter((fact): fact is Fact => fact.value !== undefined);
};

// The sheet has no buttons of its own: "Bellen" and "Mailen" act by themselves, and it closes with its cross.
const ConventionContactSheet = ({
	contact,
	onClose,
}: ConventionContactSheetProps) => (
	<Modal
		open
		onClose={onClose}
		title={contact.name}
		text={[contact.role, contact.organisation].filter(Boolean).join(' · ')}
	>
		<Actions actions={buildContactActions(contact)} />
		<FactList items={buildContactFacts(contact)} />
	</Modal>
);

export default ConventionContactSheet;
