// ConventionContactSheet is one person at a con, opened over the convention's page (a sheet from the bottom on a phone):
// their face, name, role and organisation, "Bellen" and "Mailen" first, then everything that is known about them, with
// a button that copies their number and one that copies their address, and who added them when.

import type { ConventionContact } from '@/data/cons/conventions';
import { buildPhoneUrl } from '@/lib/buildPhoneUrl';
import { formatShortDay } from '@/lib/formatDates';
import { getFirstName } from '@/lib/members/getFirstName';
import { notify } from '@/lib/notify';
import Button from '@/materials/basics/Button/Button';
import Modal from '@/materials/components/Modal/Modal';

export type ConventionContactSheetProps = {
	// The person at the con, as the convention's page loaded them.
	contact: ConventionContact;
	// Closes the sheet: back to the tab it was opened from.
	onClose: () => void;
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

// The sheet has no buttons of its own: "Bellen" and "Mailen" act by themselves, and it closes with its cross.
const ConventionContactSheet = ({
	contact,
	onClose,
}: ConventionContactSheetProps) => (
	<Modal
		open
		onClose={onClose}
		avatar={{ name: contact.name }}
		title={contact.name}
		text={[contact.role, contact.organisation].filter(Boolean).join(' · ')}
		className="convention-contact-sheet"
	>
		{(contact.phone || contact.email) && (
			<div className="convention-contact-sheet-actions">
				{contact.phone && (
					<Button
						value="Bellen"
						url={buildPhoneUrl(contact.phone)}
						icon="phone"
						isWide
					/>
				)}
				{contact.email && (
					<Button
						variant="outline"
						value="Mailen"
						url={`mailto:${contact.email}`}
						icon="mail"
						isWide
					/>
				)}
			</div>
		)}
		<ul className="convention-contact-sheet-facts">
			{buildContactFacts(contact).map((fact) => (
				<li
					key={fact.label}
					className="convention-contact-sheet-fact"
				>
					<span className="convention-contact-sheet-text">
						<span className="body is-caption convention-contact-sheet-label">{fact.label}</span>
						<span className="convention-contact-sheet-value">{fact.value}</span>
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
	</Modal>
);

export default ConventionContactSheet;
