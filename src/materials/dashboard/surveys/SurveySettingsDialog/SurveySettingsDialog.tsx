// SurveySettingsDialog is "Instellingen" of a survey draft in one dialog: its title, the ways it can be filled in (at
// least one) and the last day answers come in. The "Instellingen" card of the editor opens it.

import { FILL_MODES } from '@/lib/surveys/fillModes';
import Modal from '@/materials/components/Modal/Modal';
import CheckboxGroup from '@/materials/forms/CheckboxGroup/CheckboxGroup';
import Field from '@/materials/forms/Field/Field';
import FieldSet from '@/materials/forms/FieldSet/FieldSet';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { Enums } from '@/types/database.types';

// What the dialog holds while the settings are changed.
export type SurveySettingsDraft = {
	// The survey's title.
	title: string;
	// The ways it can be filled in.
	fillModes: Enums<'survey_fill_mode'>[];
	// The closing day as yyyy-mm-dd, as the date field gives it.
	closesOn: string;
};

export type SurveySettingsDialogProps = {
	// The settings in the dialog. Defaults to none: the dialog is closed.
	draft?: SurveySettingsDraft;
	// Called on every change in the dialog.
	onDraftChange: (draft: SurveySettingsDraft) => void;
	// Called by "Opslaan".
	onSave: () => void;
	// Called when it closes.
	onClose: () => void;
};

// What: whether a ticked value is one of the ways to fill a survey in.
// Why: CheckboxGroup hands back strings; this keeps the ticked list typed as ways, in the order they were ticked.
// Use: values.filter(isFillMode).
const isFillMode = (value: string): value is Enums<'survey_fill_mode'> => FILL_MODES.some((fillMode) => fillMode.value === value);

const SurveySettingsDialog = ({
	draft,
	onDraftChange,
	onSave,
	onClose,
}: SurveySettingsDialogProps) => {
	const isComplete = draft !== undefined && draft.title.trim() !== '' && draft.fillModes.length > 0 && draft.closesOn !== '';

	return (
		<Modal
			open={draft !== undefined}
			className="survey-settings-dialog"
			onClose={onClose}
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
							items={FILL_MODES}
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

export default SurveySettingsDialog;
