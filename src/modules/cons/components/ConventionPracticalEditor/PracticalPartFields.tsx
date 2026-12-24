import { useState } from 'react';

import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Title from '@/materials/basics/Title/Title';
import FactList from '@/materials/components/FactList/FactList';
import type { Fact } from '@/materials/components/FactList/FactList';
import Menu from '@/materials/components/Menu/Menu';
import Field from '@/materials/forms/Field/Field';
import Switch from '@/materials/forms/Switch/Switch';
import TextArea from '@/materials/forms/TextArea/TextArea';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { LoadedPracticalPart } from '@/modules/cons/data/practicalParts';
import type { Enums } from '@/types/database.types';

import PracticalIconDialog from './PracticalIconDialog';

// One part as it is changed.
export type PracticalDraftPart = {
	// Tells the parts apart, so the red of a part without a title moves along with it.
	key: string;
	// Its row. Defaults to none: a part added here.
	id?: number;
	// "Parkeren en ov".
	title: string;
	// The icon before its title: "car" for "Parkeren en ov".
	icon: Enums<'practical_part_icon'>;
	// Its lines: "Auto" with "P1 Jaarbeurs; parkeerkaart nodig".
	facts: Fact[];
	// In an edition's form: the part of the convention this row stands for, as the convention has it, which "Terug naar
	// die van de con" puts back. Defaults to none: a part of the convention's own form, or one of the edition's own.
	conventionPart?: LoadedPracticalPart;
	// For a part of the convention in an edition: hidden there ("Tonen" off). Defaults to false.
	isHidden?: boolean;
	// For a part of the convention in an edition: changed for the edition only. Defaults to false: it reads as the
	// convention has it.
	isChanged?: boolean;
};

export type PracticalPartFieldsProps = {
	// The part as it is typed.
	part: PracticalDraftPart;
	// Its place in the list, counted from 0.
	index: number;
	// The first place a part may move to: after the convention's parts in an edition's form, else 0.
	firstMovable: number;
	// How many parts there are, so the last one cannot go down.
	count: number;
	// What "Onderdeel weghalen" says it does: "Uit de informatie van alle edities van Dutch Comic Con".
	removeText: string;
	// Opens with the cursor in its title, for a part just added.
	isAdded: boolean;
	// Called with the whole part after every change.
	onChange: (part: PracticalDraftPart) => void;
	// Called with its new place, counted from 0, by "Omhoog" and "Omlaag".
	onMove: (index: number) => void;
	// "Onderdeel weghalen".
	onRemove: () => void;
};

// The table keeps at most 30 lines per part, so "Regel" goes at the thirtieth.
const MAX_LINES = 30;

// A new line.
export const EMPTY_LINE: Fact = {
	label: '',
	value: '',
};

// A title holds at least one character that is not a space.
const TITLE_PATTERN = '.*\\S.*';

/**
 * PracticalPartFields is one part of Informatie as a row of the form: its icon, name and ⋯ menu on the left, its lines
 * as fields on the right (label, what it says, a cross), with "Regel" under them; an empty line is not saved. In an
 * edition's form a part of the convention has "Tonen" instead of ⋯ and reads as the convention has it until "Aanpassen
 * voor deze editie"; "Terug naar die van de con" puts it back. On a phone the name stands over the lines.
 */
const PracticalPartFields = ({
	part,
	index,
	firstMovable,
	count,
	removeText,
	isAdded,
	onChange,
	onMove,
	onRemove,
}: PracticalPartFieldsProps) => {
	const isPhone = useMediaQuery(PHONE_QUERY);
	const [isChoosingIcon, setIsChoosingIcon] = useState(false);
	// What a screen reader reads of its fields, counted from 1.
	const number = index + 1;

	const changeLine = (place: number, line: Fact) => onChange({
		...part,
		facts: part.facts.with(place, line),
	});
	const { conventionPart } = part;
	// A part of the convention in an edition is typed in only once it is changed for the edition and shown there.
	const isTyped = !conventionPart || (part.isChanged && !part.isHidden);

	return (
		<section
			className="convention-practical-editor-part"
			aria-label={part.title || `Onderdeel ${number}`}
		>
			<Columns>
				<Column
					span={{
						default: 12,
						tablet: 4,
						desktop: 3,
					}}
				>
					<div className="convention-practical-editor-head">
						{isTyped && (
							<>
								<Button
									variant="secondary"
									icon={part.icon}
									ariaLabel={`Icoon kiezen voor onderdeel ${number}`}
									onClick={() => setIsChoosingIcon(true)}
								/>
								<Field error={conventionPart ? 'Geef dit onderdeel een naam.' : 'Geef dit onderdeel een naam, of haal het weg met ⋯.'}>
									<TextInput
										size="small"
										aria-label={`Naam van onderdeel ${number}`}
										required
										pattern={TITLE_PATTERN}
										autoFocus={isAdded}
										value={part.title}
										maxLength={60}
										placeholder="Bijv. Parkeren en ov"
										onChange={(change) => onChange({
											...part,
											title: change.target.value,
										})}
									/>
								</Field>
							</>
						)}
						{!isTyped && (
							<>
								<Icon name={part.icon} />
								<Title
									text={part.title}
									size="card"
									element="h2"
								/>
							</>
						)}
						{conventionPart && (
							<Switch
								size="compact"
								label="Tonen"
								checked={!part.isHidden}
								onCheckedChange={(isShown) => onChange({
									...part,
									isHidden: !isShown,
								})}
							/>
						)}
						{!conventionPart && (
							<Menu
								triggerLabel={`Meer voor onderdeel ${number}`}
								heading={part.title || 'Nieuw onderdeel'}
								isSheet={isPhone}
								items={[
									{
										label: 'Icoon kiezen',
										icon: part.icon,
										onClick: () => setIsChoosingIcon(true),
									},
									{
										label: 'Omhoog',
										icon: 'arrow-up',
										disabled: index === firstMovable,
										onClick: () => onMove(index - 1),
									},
									{
										label: 'Omlaag',
										icon: 'arrow-down',
										disabled: index === count - 1,
										onClick: () => onMove(index + 1),
									},
								]}
								actions={[
									{
										label: 'Onderdeel weghalen',
										description: removeText,
										icon: 'trash',
										isDanger: true,
										onClick: onRemove,
									},
								]}
							/>
						)}
					</div>
				</Column>
				<Column
					span={{
						default: 12,
						tablet: 8,
						desktop: 9,
					}}
				>
					{part.isHidden && (
						<p className="body is-small convention-practical-editor-hidden">Niet bij deze editie.</p>
					)}
					{conventionPart && !isTyped && !part.isHidden && (
						<div className="convention-practical-editor-lines">
							<FactList
								variant="two-column"
								items={part.facts}
							/>
							<Button
								value="Aanpassen voor deze editie"
								variant="text-strong"
								icon="edit"
								iconPosition="start"
								onClick={() => onChange({
									...part,
									isChanged: true,
								})}
							/>
						</div>
					)}
					{isTyped && (
						<div className="convention-practical-editor-lines">
							{part.facts.map((fact, place) => (
								<div
									key={place}
									className="convention-practical-editor-line"
								>
									<TextInput
										size="small"
										className="convention-practical-editor-label"
										aria-label={`Regel ${place + 1}: label`}
										value={fact.label}
										placeholder="Label, mag leeg"
										onChange={(change) => changeLine(place, {
											...fact,
											label: change.target.value,
										})}
									/>
									<TextArea
										rows={1}
										size="small"
										className="convention-practical-editor-value"
										aria-label={`Regel ${place + 1}: wat er staat`}
										value={fact.value}
										placeholder="Bijv. P1, parkeerkaart nodig"
										onChange={(change) => changeLine(place, {
											...fact,
											value: change.target.value.replace(/\n/g, ' '),
										})}
									/>
									<Button
										variant="text"
										icon="close"
										ariaLabel={`Regel ${place + 1} weghalen`}
										onClick={() => onChange({
											...part,
											facts: part.facts.toSpliced(place, 1),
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
							{conventionPart && (
								<Button
									value="Terug naar die van de con"
									variant="text"
									onClick={() => onChange({
										...part,
										title: conventionPart.title,
										icon: conventionPart.icon,
										facts: conventionPart.facts,
										isChanged: false,
									})}
								/>
							)}
						</div>
					)}
				</Column>
			</Columns>
			<PracticalIconDialog
				open={isChoosingIcon}
				partTitle={part.title}
				value={part.icon}
				onValueChange={(icon) => onChange({
					...part,
					icon,
				})}
				onClose={() => setIsChoosingIcon(false)}
			/>
		</section>
	);
};

export default PracticalPartFields;
