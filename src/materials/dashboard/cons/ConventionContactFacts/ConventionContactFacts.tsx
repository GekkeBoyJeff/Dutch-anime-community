// ConventionContactFacts is everything that is known about one person at a con, each with its label above it, with a
// button that copies their number and one that copies their address, and who added them when: in the dialog over the
// convention's page (ConventionContactSheet), and on a phone in a card on the page itself.

import type { ConventionContact } from '@/data/cons/conventions';
import { formatShortDay } from '@/lib/formatDates';
import { getFirstName } from '@/lib/members/getFirstName';
import { notify } from '@/lib/notify';
import Button from '@/materials/basics/Button/Button';

export type ConventionContactFactsProps = {
	// The person at the con, as the convention's page loaded them.
	contact: ConventionContact;
};

// One thing that is known about them, with its label above it.
type ConventionContactFact = {
	label: string;
	value: string;
	// What the copy button beside it is called, for a value worth copying (a number, an address). Defaults to none: no
	// button.
	copyLabel?: string;
};

// What is known about them, in the order the sheet lists it; what is empty is left out. "Toegevoegd" says who added
// them and when: "Door Name op 3 okt", with the year only when it is not this year's.
const buildContactFacts = (contact: ConventionContact): ConventionContactFact[] => {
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
			copyLabel: 'Nummer kopiëren',
		},
		{
			label: 'E-mail',
			value: contact.email,
			copyLabel: 'E-mailadres kopiëren',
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

	return facts.filter((fact): fact is ConventionContactFact => fact.value !== undefined);
};

// The browser may refuse the clipboard (without permission, or outside a secure page), so a copy says whether it worked.
const handleCopy = async (value: string) => {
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

const ConventionContactFacts = ({ contact }: ConventionContactFactsProps) => (
	<ul className="convention-contact-facts">
		{buildContactFacts(contact).map((fact) => (
			<li
				key={fact.label}
				className="convention-contact-facts-item"
			>
				<span className="convention-contact-facts-text">
					<span className="body is-caption convention-contact-facts-label">{fact.label}</span>
					<span className="convention-contact-facts-value">{fact.value}</span>
				</span>
				{fact.copyLabel && (
					<Button
						variant="outline"
						size="small"
						icon="copy"
						ariaLabel={fact.copyLabel}
						onClick={() => handleCopy(fact.value)}
					/>
				)}
			</li>
		))}
	</ul>
);

export default ConventionContactFacts;
