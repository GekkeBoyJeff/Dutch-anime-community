// NewConventionEditionDialog is "Nieuwe editie" on a convention: the name and the days of its next edition, and what
// that edition takes over from the latest one. This dialog only asks; the page makes the edition.

import { useState } from 'react';

import { countDaysBetween, parseDutchDateTime } from '@/lib/formatDates';
import Icon from '@/materials/basics/Icon/Icon';
import Title from '@/materials/basics/Title/Title';
import type { Fact } from '@/materials/components/FactList/FactList';
import Modal from '@/materials/components/Modal/Modal';
import Hint from '@/materials/dashboard/Hint/Hint';
import Field from '@/materials/forms/Field/Field';
import FieldRow from '@/materials/forms/FieldRow/FieldRow';
import TextInput from '@/materials/forms/TextInput/TextInput';

// The latest edition of a convention, with what a new edition takes over from it.
export type LatestConventionEdition = {
	// Its event, which the page makes the new edition from.
	eventId: number;
	// Its name without the convention's: "Zomer 2027".
	name: string;
	// Where DAC stands: "F12". Defaults to none.
	stand?: string;
	// Where the staff gets in: "hal 7 noord". Defaults to none.
	staffEntrance?: string;
	// Where visitors buy their con ticket. Defaults to none.
	ticketUrl?: string;
	// How long one block of the roster is, in minutes.
	blockMinutes: number;
	// How many people a block needs; fewer is a gap.
	minPerBlock: number;
	// How many people fit in a block.
	maxPerBlock: number;
};

// A new edition as the dialog hands it back: its name, and its first and last day as the browser's date fields give
// them ("2027-12-11").
export type NewConventionEditionDraft = {
	name: string;
	firstDay: string;
	lastDay: string;
};

export type NewConventionEditionDialogProps = {
	// The convention it becomes an edition of, in the line under the title and in front of the name.
	conventionName: string;
	// The latest edition, with what the new one takes over from it.
	latestEdition: LatestConventionEdition;
	// Shows a spinner on "Editie maken" while the edition is made.
	isPending: boolean;
	// Closes the dialog without making anything.
	onClose: () => void;
	// Makes the edition with the name and days typed.
	onConfirm: (draft: NewConventionEditionDraft) => void;
};

// The most days an edition can have, as the database allows.
const MAX_DAYS = 7;

const HOURS_FORMAT = new Intl.NumberFormat('nl-NL');

// Why the days cannot be made, under "Laatste dag"; none while they can, or while a day is still to be picked.
const findDaysProblem = ({ firstDay, lastDay }: NewConventionEditionDraft): string | undefined => {
	if (!firstDay || !lastDay) {
		return undefined;
	}

	const dayCount = countDaysBetween(parseDutchDateTime(firstDay), parseDutchDateTime(lastDay)) + 1;

	if (dayCount < 1) {
		return 'Ligt voor de eerste dag.';
	}

	if (dayCount > MAX_DAYS) {
		return `Een editie duurt hoogstens ${MAX_DAYS} dagen.`;
	}

	return undefined;
};

// The rows under "Overgenomen van …": the stand and the staff entrance and the ticket link as far as the latest edition
// has them, and its blocks. Each row is drawn with a green tick before it, which a FactList has no place for.
const buildTakenOverFacts = (edition: LatestConventionEdition): Fact[] => {
	const facts: Fact[] = [];
	const standAndEntrance = [edition.stand, edition.staffEntrance].filter(Boolean).join(', ');
	const people = edition.minPerBlock === edition.maxPerBlock
		? `${edition.minPerBlock} mensen`
		: `${edition.minPerBlock} tot ${edition.maxPerBlock} mensen`;

	if (standAndEntrance) {
		facts.push({
			label: 'Stand en ingang',
			value: standAndEntrance,
		});
	}

	if (edition.ticketUrl) {
		facts.push({
			label: 'Ticketlink',
			value: edition.ticketUrl,
		});
	}

	facts.push({
		label: 'Blokken',
		value: `${HOURS_FORMAT.format(edition.blockMinutes / 60)} uur, ${people}`,
	});

	return facts;
};

// The name starts with the convention's and a space, so only "Winter 2027" is left to type.
const NewConventionEditionDialog = ({
	conventionName,
	latestEdition,
	isPending,
	onClose,
	onConfirm,
}: NewConventionEditionDialogProps) => {
	const [draft, setDraft] = useState<NewConventionEditionDraft>({
		name: `${conventionName} `,
		firstDay: '',
		lastDay: '',
	});
	const daysProblem = findDaysProblem(draft);
	const isComplete = Boolean(draft.name.trim() && draft.firstDay && draft.lastDay);

	return (
		<Modal
			open
			onClose={onClose}
			className="new-convention-edition-dialog"
			title="Nieuwe editie"
			text={`Van ${conventionName}.`}
			confirmLabel="Editie maken"
			isConfirmDisabled={!isComplete || daysProblem !== undefined}
			isConfirmPending={isPending}
			onConfirm={() => onConfirm(draft)}
		>
			<Field label="Naam">
				<TextInput
					value={draft.name}
					maxLength={100}
					onChange={(change) => setDraft({
						...draft,
						name: change.target.value,
					})}
				/>
			</Field>
			<FieldRow>
				<Field label="Eerste dag">
					<TextInput
						type="date"
						icon="calendar"
						required
						value={draft.firstDay}
						onChange={(change) => setDraft({
							...draft,
							firstDay: change.target.value,
						})}
					/>
				</Field>
				<Field
					label="Laatste dag"
					error={daysProblem}
					isInvalid={daysProblem !== undefined}
				>
					<TextInput
						type="date"
						icon="calendar"
						required
						value={draft.lastDay}
						onChange={(change) => setDraft({
							...draft,
							lastDay: change.target.value,
						})}
					/>
				</Field>
			</FieldRow>
			<Title
				text={`Overgenomen van ${latestEdition.name}`}
				size="caption-caps"
				element="h3"
			/>
			<ul className="new-convention-edition-dialog-facts">
				{buildTakenOverFacts(latestEdition).map((fact) => (
					<li
						key={fact.label}
						className="new-convention-edition-dialog-fact"
					>
						<span className="new-convention-edition-dialog-tick">
							<Icon name="check" />
						</span>
						<span className="body is-small new-convention-edition-dialog-label">{fact.label}</span>
						<span className="body is-small new-convention-edition-dialog-value">{fact.value}</span>
					</li>
				))}
			</ul>
			<Hint text="Staff, het rooster en Meenemen beginnen leeg. De editie staat als concept onder Evenementen." />
		</Modal>
	);
};

export default NewConventionEditionDialog;
