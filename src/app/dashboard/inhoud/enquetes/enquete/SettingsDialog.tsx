'use client';

// 'use client' makes this dialog also run in the browser: it passes every change in its fields on to the editor.

import Modal from '@/materials/components/Modal/Modal';
import CheckboxGroup from '@/materials/forms/CheckboxGroup/CheckboxGroup';
import Field from '@/materials/forms/Field/Field';
import FieldSet from '@/materials/forms/FieldSet/FieldSet';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { Database } from '@/types/database.types';

// "Instellingen" of a survey concept in one dialog: its title, the ways it can be filled in (at least one) and the last
// day answers come in. The "Instellingen" card of the editor opens it.

type FillMode = Database['public']['Enums']['survey_fill_mode'];

// What the dialog holds while the settings are changed.
export type SettingsDraft = {
	title: string;
	fillModes: FillMode[];
	// The closing day as yyyy-mm-dd, as the date field gives it.
	closesOn: string;
};

type SettingsDialogProps = {
	// The settings in the dialog. Defaults to none: the dialog is closed.
	draft?: SettingsDraft;
	// Called on every change in the dialog.
	onDraftChange: (draft: SettingsDraft) => void;
	// Called by "Opslaan".
	onSave: () => void;
	// Called by "Annuleren", the cross and Escape.
	onClose: () => void;
};

// The ways to fill a survey in, in the order the fill-in page shows them.
export const FILL_MODES: {
	mode: FillMode;
	label: string;
	description: string;
}[] = [
	{
		mode: 'anonymous',
		label: 'Helemaal anoniem',
		description: 'Niemand ziet wie je bent, ook de redactie niet',
	},
	{
		mode: 'discord_name',
		label: 'Met je Discord-naam',
		description: 'Je antwoorden staan op die naam',
	},
	{
		mode: 'account',
		label: 'Inloggen',
		description: 'Je kunt je antwoorden later aanpassen of weghalen',
	},
];

// What: whether a ticked value is one of the ways to fill a survey in.
// Why: CheckboxGroup hands back strings; this keeps the ticked list typed as ways, in the order they were ticked.
// Use: values.filter(isFillMode).
const isFillMode = (value: string): value is FillMode => FILL_MODES.some((fillMode) => fillMode.mode === value);

// "a, b of c".
const OR_LIST_FORMAT = new Intl.ListFormat('nl-NL', { type: 'disjunction' });

// The ways as the "Instellingen" card writes them: "Anoniem, Discord-naam of ingelogd".
export const describeFillModes = (fillModes: FillMode[]): string => {
	const words: string[] = [];

	if (fillModes.includes('anonymous')) {
		words.push('anoniem');
	}

	if (fillModes.includes('discord_name')) {
		words.push('Discord-naam');
	}

	if (fillModes.includes('account')) {
		words.push('ingelogd');
	}

	const sentence = OR_LIST_FORMAT.format(words);

	return sentence.charAt(0).toUpperCase() + sentence.slice(1);
};

const SettingsDialog = ({
	draft,
	onDraftChange,
	onSave,
	onClose,
}: SettingsDialogProps) => {
	const isComplete = draft !== undefined && draft.title.trim() !== '' && draft.fillModes.length > 0 && draft.closesOn !== '';

	return (
		<Modal
			open={draft !== undefined}
			className="survey-settings-dialog"
			onOpenChange={(isOpen) => !isOpen && onClose()}
			title="Instellingen"
			text="Tot je hem verstuurt, kun je alles nog aanpassen."
			confirmLabel="Opslaan"
			isConfirmDisabled={!isComplete}
			onConfirm={onSave}
		>
			{draft && (
				<>
					<Field label="Titel">
						<TextInput
							size="small"
							required
							maxLength={120}
							value={draft.title}
							onChange={(change) => onDraftChange({
								...draft,
								title: change.target.value,
							})}
						/>
					</Field>
					<FieldSet legend="Invullen">
						<CheckboxGroup
							ariaLabel="Invullen"
							variant="row"
							value={draft.fillModes}
							onValueChange={(values) => onDraftChange({
								...draft,
								fillModes: values.filter(isFillMode),
							})}
							options={FILL_MODES.map((fillMode) => ({
								value: fillMode.mode,
								label: fillMode.label,
								description: fillMode.description,
							}))}
						/>
					</FieldSet>
					<Field
						label="Sluit"
						description="Tot 23:59 die dag."
					>
						<TextInput
							type="date"
							size="small"
							icon="calendar"
							required
							value={draft.closesOn}
							onChange={(change) => onDraftChange({
								...draft,
								closesOn: change.target.value,
							})}
						/>
					</Field>
				</>
			)}
		</Modal>
	);
};

export default SettingsDialog;
