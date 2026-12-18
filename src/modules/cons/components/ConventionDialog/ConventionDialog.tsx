// ConventionDialog is the dialog "Nieuwe conventie" on Cons and "Conventie aanpassen" on a convention: its logo or its
// letters on a colour beside its name, what DAC does there, where it is, how often it comes back and its site, and when
// it is changed also who at DAC keeps the contact and "Conventie verwijderen". A new convention is kept by whoever makes
// it. This dialog only asks; the page saves.

import { useState } from 'react';

import type { PickedImage } from '@/data/uploadImage';
import Button from '@/materials/basics/Button/Button';
import Modal from '@/materials/components/Modal/Modal';
import CheckboxGroup from '@/materials/forms/CheckboxGroup/CheckboxGroup';
import Field from '@/materials/forms/Field/Field';
import FieldRow from '@/materials/forms/FieldRow/FieldRow';
import FieldSet from '@/materials/forms/FieldSet/FieldSet';
import Select from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';
import ConventionMarkField from '@/modules/cons/components/ConventionMarkField/ConventionMarkField';
import type { ConventionActivity } from '@/modules/cons/lib/conventionActivities';
import { CONVENTION_ACTIVITIES, CONVENTION_ACTIVITY_KEYS } from '@/modules/cons/lib/conventionActivities';
import { formatEditionsPerYear } from '@/modules/cons/lib/formatEditionsPerYear';
import type { Enums } from '@/types/database.types';

// A convention as the dialog hands it back: what was typed and chosen.
export type ConventionDraft = {
	name: string;
	// The short name on a member's badge ("DCC"), at most 12 characters.
	shortName: string;
	// The colour of the square with its short name and of its members' badges.
	colour: Enums<'convention_colour'>;
	// Its logo, stored or just picked. Defaults to none: the square shows the short name.
	logo?: PickedImage;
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

// The short name a convention gets when nobody types one: the first letter of each word of its name ("DCC" for "Dutch
// Comic Con", at most four), or for a single word its capitals ("AC" for "AnimeCon") or its first two letters ("CA" for
// "Castlefest").
const suggestShortName = (name: string): string => {
	const words = name.match(/[\p{L}\p{N}]+/gu) ?? [];
	const firstWord = words[0] ?? '';
	const capitals = firstWord.match(/\p{Lu}/gu) ?? [];

	if (words.length > 1) {
		return words.slice(0, 4).map((word) => word.charAt(0)).join('').toUpperCase();
	}

	if (capitals.length > 1) {
		return capitals.slice(0, 4).join('');
	}

	return firstWord.slice(0, 2).toUpperCase();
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
	const suggestedShortName = suggestShortName(draft.name);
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
			isConfirmDisabled={!draft.name.trim() || draft.activities.length === 0 || !draft.place.trim()}
			isConfirmPending={isPending}
			onConfirm={() => onConfirm({
				...draft,
				shortName: draft.shortName.trim() || suggestedShortName,
			})}
			className="convention-dialog"
		>
			<Field
				label="Logo en naam"
				description={draft.logo
					? 'Tik op het logo om het te vervangen of weg te halen.'
					: 'Zonder logo staan de beginletters op een kleur.'}
			>
				<div className="convention-dialog-name">
					<ConventionMarkField
						shortName={draft.shortName}
						suggestedShortName={suggestedShortName}
						colour={draft.colour}
						logo={draft.logo}
						onShortNameChange={(shortName) => setDraft({
							...draft,
							shortName,
						})}
						onColourChange={(colour) => setDraft({
							...draft,
							colour,
						})}
						onLogoChange={(logo) => setDraft({
							...draft,
							logo,
						})}
					/>
					<TextInput
						value={draft.name}
						maxLength={100}
						onChange={(change) => setDraft({
							...draft,
							name: change.target.value,
						})}
					/>
				</div>
			</Field>
			<FieldSet legend="Wat DAC er doet">
				<CheckboxGroup
					ariaLabel="Wat DAC er doet"
					variant="card"
					boxPosition="end"
					isSideBySide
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
