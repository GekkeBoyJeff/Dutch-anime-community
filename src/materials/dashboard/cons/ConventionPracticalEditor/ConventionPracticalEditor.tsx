// ConventionPracticalEditor is the form of a convention's "Praktisch": a bar that says the change holds for every
// edition, with "Annuleren" and "Opslaan", then the convention's address and each part with its icon, its title, whether
// the staff reads it, and its lines, each a label with what it says.

import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Meta from '@/materials/basics/Meta/Meta';
import Stack from '@/materials/basics/Stack/Stack';
import Card from '@/materials/components/Card/Card';
import type { Fact } from '@/materials/components/FactList/FactList';
import Field from '@/materials/forms/Field/Field';
import FieldRow from '@/materials/forms/FieldRow/FieldRow';
import Select from '@/materials/forms/Select/Select';
import Switch from '@/materials/forms/Switch/Switch';
import TextInput from '@/materials/forms/TextInput/TextInput';
import { Constants } from '@/types/database.types';
import type { Enums } from '@/types/database.types';

// One part as it is changed.
export type PracticalDraftPart = {
	// Its row. Defaults to none: a part added here.
	id?: number;
	// "Parkeren en ov".
	title: string;
	// The icon before its title: "car" for "Parkeren en ov".
	icon: Enums<'practical_part_icon'>;
	// Whether the staff of the editions, and the event team, read it ("Staff ziet dit").
	isForStaff: boolean;
	// Its lines: "Auto" with "P1 Jaarbeurs; parkeerkaart nodig".
	facts: Fact[];
};

// Praktisch as it is changed.
export type PracticalDraft = {
	// The address on top of Praktisch: "Jaarbeursplein 6, Utrecht"; empty for none.
	address: string;
	// The parts, in their order.
	parts: PracticalDraftPart[];
};

export type ConventionPracticalEditorProps = {
	// The convention, in the bar: "Je past Praktisch aan voor alle edities van Dutch Comic Con".
	conventionName: string;
	// What is typed.
	value: PracticalDraft;
	// Shows a spinner on "Opslaan" while it saves.
	isPending: boolean;
	// Called with all of it after every change.
	onValueChange: (value: PracticalDraft) => void;
	// "Annuleren": stops without saving.
	onCancel: () => void;
	// "Opslaan": saves what is typed.
	onSave: () => void;
};

// The table keeps at most 30 lines per part, so "Regel" goes at the thirtieth.
const MAX_LINES = 30;

// A new line, and a new part with one line to fill in.
const EMPTY_LINE: Fact = {
	label: '',
	value: '',
};
const EMPTY_PART: PracticalDraftPart = {
	title: '',
	icon: 'info',
	isForStaff: false,
	facts: [EMPTY_LINE],
};

// What each icon of a part stands for, in the choice of icon.
const ICON_LABELS: Record<Enums<'practical_part_icon'>, string> = {
	info: 'Algemeen',
	door: 'Ingang',
	car: 'Vervoer',
	clock: 'Tijden',
	plug: 'Stand',
	gem: 'Afspraken',
	warning: 'Regels',
};

// The icons a part can have, in the order the database lists them, each with its word.
const ICON_ITEMS = Constants.public.Enums.practical_part_icon.map((icon) => ({
	value: icon,
	label: ICON_LABELS[icon],
	icon,
}));

type PracticalPartFieldsProps = {
	// The part as it is typed.
	part: PracticalDraftPart;
	// Its place in the list, from 1, for what a screen reader reads of its fields.
	number: number;
	// Called with the whole part after every change.
	onChange: (part: PracticalDraftPart) => void;
	// "Onderdeel weghalen".
	onRemove: () => void;
};

// The card of one part: its icon and title, "Staff ziet dit", each line as a label and what it says with a button that
// takes the line away, and under them "Regel" and "Onderdeel weghalen".
const PracticalPartFields = ({
	part,
	number,
	onChange,
	onRemove,
}: PracticalPartFieldsProps) => {
	const changeLine = (index: number, line: Fact) => onChange({
		...part,
		facts: part.facts.with(index, line),
	});

	// The choice hands back a plain string; only an icon of the set goes into the part.
	const handleIconChange = (value: string | null) => {
		const icon = Constants.public.Enums.practical_part_icon.find((item) => item === value);

		if (icon) {
			onChange({
				...part,
				icon,
			});
		}
	};

	return (
		<Card
			variant="outline"
			ariaLabel={part.title || `Onderdeel ${number}`}
		>
			<FieldRow>
				<Field className="convention-practical-editor-icon">
					<Select
						size="small"
						ariaLabel={`Icoon van onderdeel ${number}`}
						items={ICON_ITEMS}
						value={part.icon}
						onValueChange={handleIconChange}
					/>
				</Field>
				<Field
					error="Een onderdeel heeft een titel nodig."
					isInvalid={part.title.trim() === ''}
				>
					<TextInput
						size="small"
						aria-label={`Titel van onderdeel ${number}`}
						value={part.title}
						maxLength={60}
						placeholder="Bijv. Parkeren en ov"
						onChange={(change) => onChange({
							...part,
							title: change.target.value,
						})}
					/>
				</Field>
			</FieldRow>
			<Switch
				size="compact"
				label="Staff ziet dit"
				checked={part.isForStaff}
				onCheckedChange={(isForStaff) => onChange({
					...part,
					isForStaff,
				})}
			/>
			{part.facts.map((fact, index) => (
				<div
					// Lines have no id of their own; their place in the part is what the fields change.
					key={index}
					className="convention-practical-editor-line"
				>
					<FieldRow>
						<Field className="convention-practical-editor-label">
							<TextInput
								size="small"
								aria-label={`Regel ${index + 1}: waarover`}
								value={fact.label}
								placeholder="Bijv. Auto"
								onChange={(change) => changeLine(index, {
									...fact,
									label: change.target.value,
								})}
							/>
						</Field>
						<Field>
							<TextInput
								size="small"
								aria-label={`Regel ${index + 1}: wat er staat`}
								value={fact.value}
								placeholder="Bijv. P1, parkeerkaart nodig"
								onChange={(change) => changeLine(index, {
									...fact,
									value: change.target.value,
								})}
							/>
						</Field>
					</FieldRow>
					<Button
						variant="text"
						size="small"
						icon="close"
						ariaLabel={`Regel ${index + 1} weghalen`}
						onClick={() => onChange({
							...part,
							facts: part.facts.toSpliced(index, 1),
						})}
					/>
				</div>
			))}
			<div className="convention-practical-editor-part-actions">
				{part.facts.length < MAX_LINES && (
					<Button
						value="Regel"
						variant="text"
						size="small"
						icon="plus"
						iconPosition="start"
						onClick={() => onChange({
							...part,
							facts: [...part.facts, EMPTY_LINE],
						})}
					/>
				)}
				<Button
					value="Onderdeel weghalen"
					variant="text-danger"
					size="small"
					icon="trash"
					iconPosition="start"
					onClick={onRemove}
				/>
			</div>
		</Card>
	);
};

const ConventionPracticalEditor = ({
	conventionName,
	value,
	isPending,
	onValueChange,
	onCancel,
	onSave,
}: ConventionPracticalEditorProps) => {
	// The table refuses a part without a title, so "Opslaan" waits until every part has one.
	const isComplete = value.parts.every((part) => part.title.trim() !== '');

	return (
		<Stack className="convention-practical-editor">
			<div className="convention-practical-editor-bar">
				<Meta
					items={[
						{
							icon: 'edit',
							text: `Je past Praktisch aan voor alle edities van ${conventionName}`,
						},
					]}
				/>
				<div className="convention-practical-editor-actions">
					<Button
						value="Annuleren"
						variant="outline"
						size="small"
						onClick={onCancel}
					/>
					<Button
						value="Opslaan"
						size="small"
						disabled={!isComplete}
						isPending={isPending}
						onClick={onSave}
					/>
				</div>
			</div>
			<Field
				label="Adres"
				description="Bovenaan Praktisch, na de plaats. Mag leeg."
			>
				<TextInput
					size="small"
					value={value.address}
					maxLength={200}
					placeholder="Bijv. Jaarbeursplein 6, Utrecht"
					onChange={(change) => onValueChange({
						...value,
						address: change.target.value,
					})}
				/>
			</Field>
			{value.parts.length > 0 && (
				<Columns>
					{value.parts.map((part, index) => (
						<Column
							// A new part has no id yet; its place in the list is what the fields change.
							key={index}
							span={{
								default: 12,
								desktop: 6,
							}}
						>
							<PracticalPartFields
								part={part}
								number={index + 1}
								onChange={(changed) => onValueChange({
									...value,
									parts: value.parts.with(index, changed),
								})}
								onRemove={() => onValueChange({
									...value,
									parts: value.parts.toSpliced(index, 1),
								})}
							/>
						</Column>
					))}
				</Columns>
			)}
			<Button
				value="Onderdeel toevoegen"
				variant="dashed"
				icon="plus"
				iconPosition="start"
				onClick={() => onValueChange({
					...value,
					parts: [...value.parts, EMPTY_PART],
				})}
			/>
		</Stack>
	);
};

export default ConventionPracticalEditor;
