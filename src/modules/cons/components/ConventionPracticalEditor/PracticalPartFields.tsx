// PracticalPartFields is one part of Praktisch as it is changed: its icon, its title typed in place, "Staff ziet dit" and
// its ⋯ menu on one row, then each line as a label typed in place with a field for what it says, and "Regel" under them.
// A line left empty is not saved; its field grows with the text, and an Enter in it becomes a space. On a phone "Staff ziet dit" stands on a row of its own and a line is a box with the
// label over the text, with a cross that takes it away.

import { useState } from 'react';

import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import type { Fact } from '@/materials/components/FactList/FactList';
import Menu from '@/materials/components/Menu/Menu';
import Field from '@/materials/forms/Field/Field';
import Switch from '@/materials/forms/Switch/Switch';
import TextArea from '@/materials/forms/TextArea/TextArea';
import TextInput from '@/materials/forms/TextInput/TextInput';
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
	// Whether the staff of the editions, and the event team, read it ("Staff ziet dit").
	isForStaff: boolean;
	// Its lines: "Auto" with "P1 Jaarbeurs; parkeerkaart nodig".
	facts: Fact[];
};

export type PracticalPartFieldsProps = {
	// The part as it is typed.
	part: PracticalDraftPart;
	// Its place in the list, counted from 0.
	index: number;
	// How many parts there are, so the last one cannot go down.
	count: number;
	// The convention, in what "Onderdeel weghalen" says it does.
	conventionName: string;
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

const PracticalPartFields = ({
	part,
	index,
	count,
	conventionName,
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

	return (
		<section
			className={classNames('convention-practical-editor-part', part.id === undefined && 'is-new')}
			aria-label={part.title || `Onderdeel ${number}`}
		>
			<div className="convention-practical-editor-head">
				<Button
					variant="secondary"
					icon={part.icon}
					ariaLabel={`Icoon kiezen voor onderdeel ${number}`}
					onClick={() => setIsChoosingIcon(true)}
				/>
				<Field error="Geef dit onderdeel een naam, of haal het weg met ⋯.">
					<TextInput
						variant={isPhone ? 'field' : 'plain'}
						size="small"
						aria-label={`Titel van onderdeel ${number}`}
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
				<Switch
					size={isPhone ? 'default' : 'compact'}
					label="Staff ziet dit"
					description={isPhone ? 'Ook bij Praktisch van elke editie, voor de staff' : undefined}
					checked={part.isForStaff}
					onCheckedChange={(isForStaff) => onChange({
						...part,
						isForStaff,
					})}
				/>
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
							disabled: index === 0,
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
							description: `Uit Praktisch van alle edities van ${conventionName}`,
							icon: 'trash',
							isDanger: true,
							onClick: onRemove,
						},
					]}
				/>
			</div>
			{part.facts.map((fact, place) => (
				<div
					key={place}
					className="convention-practical-editor-line"
				>
					<TextInput
						variant="plain"
						size="small"
						className="convention-practical-editor-label"
						aria-label={`Regel ${place + 1}: waarover`}
						value={fact.label}
						placeholder="Bijv. Auto"
						onChange={(change) => changeLine(place, {
							...fact,
							label: change.target.value,
						})}
					/>
					{isPhone && (
						<Button
							variant="text"
							icon="close"
							ariaLabel={`Regel ${place + 1} weghalen`}
							onClick={() => onChange({
								...part,
								facts: part.facts.toSpliced(place, 1),
							})}
						/>
					)}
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
