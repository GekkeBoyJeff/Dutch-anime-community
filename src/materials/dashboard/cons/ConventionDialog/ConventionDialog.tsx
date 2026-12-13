// ConventionDialog is the dialog "Nieuwe conventie" on Cons and "Conventie aanpassen" on a convention: its name, its
// short name and colour, what DAC does there, where it is, how often it comes back and its site, and when it is changed
// also who at DAC keeps the contact and "Conventie verwijderen". A new convention is kept by whoever makes it. This
// dialog only asks; the page saves.

import { useState } from 'react';

import { CONVENTION_ACTIVITIES, CONVENTION_ACTIVITY_KEYS } from '@/lib/cons/conventionActivities';
import type { ConventionActivity } from '@/lib/cons/conventionActivities';
import { formatEditionsPerYear } from '@/lib/cons/formatEditionsPerYear';
import Button from '@/materials/basics/Button/Button';
import Interactive from '@/materials/basics/Interactive/Interactive';
import LetterMark from '@/materials/basics/LetterMark/LetterMark';
import Modal from '@/materials/components/Modal/Modal';
import CheckboxGroup from '@/materials/forms/CheckboxGroup/CheckboxGroup';
import Field from '@/materials/forms/Field/Field';
import FieldRow from '@/materials/forms/FieldRow/FieldRow';
import FieldSet from '@/materials/forms/FieldSet/FieldSet';
import Select from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';
import { Constants } from '@/types/database.types';
import type { Enums } from '@/types/database.types';

// A convention as the dialog hands it back: what was typed and chosen.
export type ConventionDraft = {
	name: string;
	// The short name on a member's badge ("DCC"), at most 12 characters.
	shortName: string;
	// The colour of the square with its short name and of its members' badges.
	colour: Enums<'convention_colour'>;
	// What DAC does there: a stand, events or both. At least one is needed.
	activities: ConventionActivity[];
	place: string;
	// How often it comes back: 1 to 4 times a year.
	editionsPerYear: number;
	// Its site as typed; empty for none.
	website: string;
	// Who at DAC keeps the contact; null for nobody. A new convention leaves it to the database: whoever makes it.
	contactMemberId: number | null;
};

// Someone who may be chosen to keep the contact: a member who may change Cons.
export type ConsEditor = {
	memberId: number;
	name: string;
};

export type ConventionDialogProps = {
	// The convention to change, as it is saved. Defaults to none: "Nieuwe conventie".
	convention?: ConventionDraft;
	// Who may be chosen under "Bij DAC" when the convention is changed. Defaults to none.
	editors?: ConsEditor[];
	// Shows a spinner on the main button while the convention is saved.
	isPending: boolean;
	// Closes the dialog without saving.
	onClose: () => void;
	// Saves what was typed and chosen.
	onConfirm: (draft: ConventionDraft) => void;
	// Opens the dialog that removes the convention, from "Conventie verwijderen" at the foot. Defaults to none: a new
	// convention.
	onDelete?: () => void;
};

// What DAC can do there as checkboxes, and how often a convention can come back.
const ACTIVITY_ITEMS = CONVENTION_ACTIVITY_KEYS.map((activity) => ({
	value: activity,
	label: CONVENTION_ACTIVITIES[activity].label,
	description: CONVENTION_ACTIVITIES[activity].description,
}));
const EDITIONS_PER_YEAR = [1, 2, 3, 4];

// The name a screen reader reads for each colour under "Kleur".
const COLOUR_NAMES: Record<Enums<'convention_colour'>, string> = {
	plum: 'Plum',
	purple: 'Paars',
	blue: 'Blauw',
	teal: 'Petrol',
	green: 'Groen',
	yellow: 'Oker',
	orange: 'Oranje',
	red: 'Rood',
};

// What a new convention starts with.
const NEW_CONVENTION: ConventionDraft = {
	name: '',
	shortName: '',
	colour: 'plum',
	activities: [],
	place: '',
	editionsPerYear: 1,
	website: '',
	contactMemberId: null,
};

const ConventionDialog = ({
	convention,
	editors = [],
	isPending,
	onClose,
	onConfirm,
	onDelete,
}: ConventionDialogProps) => {
	const [draft, setDraft] = useState<ConventionDraft>(convention ?? NEW_CONVENTION);
	const isNew = convention === undefined;
	// The contact shows only when they may still be chosen; someone who lost Cons stays saved until another is picked.
	const isContactChoosable = editors.some((editor) => editor.memberId === draft.contactMemberId);

	// The checkboxes hand back plain strings; only what DAC can do goes into the draft, in its own order.
	const handleActivitiesChange = (values: string[]) => setDraft({
		...draft,
		activities: CONVENTION_ACTIVITY_KEYS.filter((activity) => values.includes(activity)),
	});

	return (
		<Modal
			open
			onClose={onClose}
			title={isNew ? 'Nieuwe conventie' : 'Conventie aanpassen'}
			text={isNew
				? 'Jij wordt het contact bij DAC. Contacten, het praktische en edities voeg je daarna toe.'
				: `Geldt voor alle edities van ${convention.name}.`}
			confirmLabel={isNew ? 'Maken' : 'Opslaan'}
			isConfirmDisabled={!draft.name.trim() || !draft.shortName.trim() || draft.activities.length === 0 || !draft.place.trim()}
			isConfirmPending={isPending}
			onConfirm={() => onConfirm(draft)}
			className="convention-dialog"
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
			<Field
				label="Afkorting"
				description="Op de badges van leden"
			>
				<TextInput
					value={draft.shortName}
					placeholder="Bijv. DCC"
					maxLength={12}
					onChange={(change) => setDraft({
						...draft,
						shortName: change.target.value,
					})}
				/>
			</Field>
			<Field
				label="Kleur"
				description="Van de afkorting en de badges van leden"
			>
				<div
					className="convention-dialog-colours"
					role="group"
					aria-label="Kleur"
				>
					{Constants.public.Enums.convention_colour.map((colour) => (
						<Interactive
							key={colour}
							ariaLabel={COLOUR_NAMES[colour]}
							ariaPressed={draft.colour === colour}
							onClick={() => setDraft({
								...draft,
								colour,
							})}
						>
							<LetterMark
								value={draft.shortName}
								tone={colour}
								size={32}
							/>
						</Interactive>
					))}
				</div>
			</Field>
			<FieldSet legend="Wat DAC er doet">
				<CheckboxGroup
					ariaLabel="Wat DAC er doet"
					isDivided
					value={draft.activities}
					items={ACTIVITY_ITEMS}
					onValueChange={handleActivitiesChange}
				/>
			</FieldSet>
			<FieldRow>
				<Field label="Waar">
					<TextInput
						value={draft.place}
						placeholder="Bijv. Keukenhof, Lisse"
						maxLength={200}
						onChange={(change) => setDraft({
							...draft,
							place: change.target.value,
						})}
					/>
				</Field>
				<Field label="Hoe vaak">
					<Select
						value={String(draft.editionsPerYear)}
						items={EDITIONS_PER_YEAR.map((count) => ({
							value: String(count),
							label: formatEditionsPerYear(count),
						}))}
						onValueChange={(value) => setDraft({
							...draft,
							editionsPerYear: Number(value ?? 1),
						})}
					/>
				</Field>
			</FieldRow>
			<Field label="Website">
				<TextInput
					value={draft.website}
					placeholder="Mag leeg"
					maxLength={300}
					onChange={(change) => setDraft({
						...draft,
						website: change.target.value,
					})}
				/>
			</Field>
			{!isNew && (
				<Field
					label="Bij DAC"
					description="Te kiezen uit wie Cons mag aanpassen"
				>
					<Select
						value={isContactChoosable ? String(draft.contactMemberId) : null}
						placeholder="Kies wie het contact houdt"
						items={editors.map((editor) => ({
							value: String(editor.memberId),
							label: editor.name,
						}))}
						onValueChange={(value) => setDraft({
							...draft,
							contactMemberId: value === null ? null : Number(value),
						})}
					/>
				</Field>
			)}
			{onDelete && (
				<div>
					<Button
						variant="text-danger"
						icon="trash"
						value="Conventie verwijderen"
						onClick={onDelete}
					/>
				</div>
			)}
		</Modal>
	);
};

export default ConventionDialog;
