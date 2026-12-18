// ConventionPracticalEditor is the form of a convention's "Praktisch": a bar that says the change holds for every
// edition, with "Annuleren" and "Opslaan", then the convention's address and each part as it reads, without a frame: its
// icon and its title in bold with "Staff ziet dit" beside them, and its lines, each a label in grey with what it says in
// a field. The title and the labels are typed in place; a part's ⋯ menu chooses its icon and takes it away.

import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Meta from '@/materials/basics/Meta/Meta';
import Stack from '@/materials/basics/Stack/Stack';
import type { Fact } from '@/materials/components/FactList/FactList';
import Menu from '@/materials/components/Menu/Menu';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import Field from '@/materials/forms/Field/Field';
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

// The icons a part can have, in the order the database lists them, each with its word, as the choice in a part's ⋯
// menu.
const ICON_ITEMS: MenuItem[] = Constants.public.Enums.practical_part_icon.map((icon) => ({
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

// One part: its icon, its title typed in place, "Staff ziet dit" and its ⋯ menu on one row, then each line as a label
// typed in place beside a field with what it says, and "Regel" under them. A line left empty is not saved, so emptying
// a line takes it away.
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

	// The menu hands back the word of the icon chosen; only an icon of the set goes into the part.
	const handleIconChange = (label: string) => {
		const icon = Constants.public.Enums.practical_part_icon.find((item) => ICON_LABELS[item] === label);

		if (icon) {
			onChange({
				...part,
				icon,
			});
		}
	};

	return (
		<section
			className="convention-practical-editor-part"
			aria-label={part.title || `Onderdeel ${number}`}
		>
			<div className="convention-practical-editor-head">
				<Icon name={part.icon} />
				<Field
					error="Een onderdeel heeft een titel nodig."
					isInvalid={part.title.trim() === ''}
				>
					<TextInput
						variant="plain"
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
				<Switch
					size="compact"
					label="Staff ziet dit"
					checked={part.isForStaff}
					onCheckedChange={(isForStaff) => onChange({
						...part,
						isForStaff,
					})}
				/>
				<Menu
					triggerLabel={`Meer voor onderdeel ${number}`}
					heading="Icoon"
					items={ICON_ITEMS}
					value={ICON_LABELS[part.icon]}
					onValueChange={handleIconChange}
					actions={[
						{
							label: 'Onderdeel weghalen',
							icon: 'trash',
							isDanger: true,
							onClick: onRemove,
						},
					]}
				/>
			</div>
			{part.facts.map((fact, index) => (
				<div
					// Lines have no id of their own; their place in the part is what the fields change.
					key={index}
					className="convention-practical-editor-line"
				>
					<TextInput
						variant="plain"
						size="small"
						className="convention-practical-editor-label"
						aria-label={`Regel ${index + 1}: waarover`}
						value={fact.label}
						placeholder="Bijv. Auto"
						onChange={(change) => changeLine(index, {
							...fact,
							label: change.target.value,
						})}
					/>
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
				</div>
			))}
			{part.facts.length < MAX_LINES && (
				<Button
					value="Regel"
					variant="text-strong"
					icon="plus"
					onClick={() => onChange({
						...part,
						facts: [...part.facts, EMPTY_LINE],
					})}
				/>
			)}
		</section>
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
						onClick={onCancel}
					/>
					<Button
						value="Opslaan"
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
				variant="text-strong"
				icon="plus"
				onClick={() => onValueChange({
					...value,
					parts: [...value.parts, EMPTY_PART],
				})}
			/>
		</Stack>
	);
};

export default ConventionPracticalEditor;
