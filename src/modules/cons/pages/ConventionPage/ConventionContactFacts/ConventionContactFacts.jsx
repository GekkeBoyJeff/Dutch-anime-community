import { formatShortDay } from '@/lib/formatDates';
import { getFirstName } from '@/lib/getFirstName';
import { notify } from '@/lib/notify';
import FactList from '@/materials/components/FactList/FactList';

// The browser may refuse the clipboard (without permission, or outside a secure page), so a copy says whether it worked.
const handleCopy = async (value) => {
	try {
		await navigator.clipboard.writeText(value);
		notify({ title: 'Gekopieerd.' });
	} catch {
		notify({
			type: 'error',
			title: 'Kopiëren lukte niet.',
		});
	}
};

// The button that copies a number or an address, or none when there is nothing to copy.
const buildCopyAction = (label, value) => (value === undefined
	? undefined
	: {
		variant: 'outline',
		icon: 'copy',
		ariaLabel: label,
		onClick: () => handleCopy(value),
	});

// What is known about them, in the order the sheet lists it; what is empty is left out. "Toegevoegd" says who added
// them and when: "Door Name op 3 okt", with the year only when it is not this year's.
const buildContactFacts = (contact) => {
	const added = formatShortDay(contact.createdAt);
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
			action: buildCopyAction('Nummer kopiëren', contact.phone),
		},
		{
			label: 'E-mail',
			value: contact.email,
			action: buildCopyAction('E-mailadres kopiëren', contact.email),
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

	return facts.filter((fact) => fact.value !== undefined);
};

/**
 * ConventionContactFacts is everything that is known about one person at a con, each with its label above it, with a
 * button that copies their number and one that copies their address, and who added them when: in the dialog over the
 * convention's page (ConventionContactSheet), and on a phone in a card on the page itself.
 */
const ConventionContactFacts = ({
	// The person at the con, as the convention's page loaded them.
	contact,
}) => (
	<FactList
		variant="stacked"
		items={buildContactFacts(contact)}
	/>
);

export default ConventionContactFacts;
