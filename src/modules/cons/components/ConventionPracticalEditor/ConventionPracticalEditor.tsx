// ConventionPracticalEditor is the form of a convention's "Praktisch": a bar that says the change holds for every
// edition, the convention's address, each part with its fields (PracticalPartFields), and "Onderdeel toevoegen". A part
// without a title turns red only once "Opslaan" is pressed, and the form goes to it. "Annuleren" and "Opslaan" stand in
// the bar on a computer; below that width the page puts them in the tab bar, which submits the form through its ref.

import { useState } from 'react';
import type { Ref } from 'react';

import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { moveItem } from '@/hooks/useDragOrder';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Meta from '@/materials/basics/Meta/Meta';
import Field from '@/materials/forms/Field/Field';
import Form from '@/materials/forms/Form/Form';
import TextInput from '@/materials/forms/TextInput/TextInput';

import type { PracticalDraftPart } from './PracticalPartFields';
import PracticalPartFields, { EMPTY_LINE } from './PracticalPartFields';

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
	// "Opslaan", once every part has a title: saves what is typed.
	onSave: () => void;
	// Ref to the <form>, for a button outside it that submits it.
	ref?: Ref<HTMLFormElement>;
};

const ConventionPracticalEditor = ({
	conventionName,
	value,
	isPending,
	onValueChange,
	onCancel,
	onSave,
	ref,
}: ConventionPracticalEditorProps) => {
	const isPhone = useMediaQuery(PHONE_QUERY);
	// The part added last, which opens with the cursor in its title.
	const [addedKey, setAddedKey] = useState<string>();

	const changeParts = (parts: PracticalDraftPart[]) => onValueChange({
		...value,
		parts,
	});

	const handleAdd = () => {
		const key = crypto.randomUUID();

		setAddedKey(key);
		changeParts([
			...value.parts,
			{
				key,
				title: '',
				icon: 'info',
				isForStaff: false,
				facts: [EMPTY_LINE],
			},
		]);
	};

	return (
		<Form
			ref={ref}
			className="convention-practical-editor"
			onSubmit={onSave}
		>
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
						type="submit"
						value="Opslaan"
						isPending={isPending}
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
							key={part.key}
							span={{
								default: 12,
								desktop: 6,
							}}
						>
							<PracticalPartFields
								part={part}
								index={index}
								count={value.parts.length}
								conventionName={conventionName}
								isAdded={part.key === addedKey}
								onChange={(changed) => changeParts(value.parts.with(index, changed))}
								onMove={(to) => changeParts(moveItem(value.parts, index, to))}
								onRemove={() => changeParts(value.parts.toSpliced(index, 1))}
							/>
						</Column>
					))}
				</Columns>
			)}
			<Button
				value="Onderdeel toevoegen"
				variant={isPhone ? 'dashed' : 'text-strong'}
				icon="plus"
				isWide={isPhone}
				onClick={handleAdd}
			/>
		</Form>
	);
};

export default ConventionPracticalEditor;
