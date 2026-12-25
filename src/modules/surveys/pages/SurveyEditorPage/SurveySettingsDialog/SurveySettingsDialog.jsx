import { useState } from 'react';

import Modal from '@/materials/components/Modal/Modal';
import CheckboxGroup from '@/materials/forms/CheckboxGroup/CheckboxGroup';
import Field from '@/materials/forms/Field/Field';
import FieldSet from '@/materials/forms/FieldSet/FieldSet';
import TextInput from '@/materials/forms/TextInput/TextInput';
import { TITLE_MAX_LENGTH, useSaveSurveySettings } from '@/modules/surveys/data/surveys';
import { FILL_MODES } from '@/modules/surveys/lib/fillModes';

/**
 * SurveySettingsDialog is "Instellingen" of a survey draft in one dialog: its title, the ways it can be filled in (at
 * least one) and the last day answers come in. The "Instellingen" card of the editor opens it, and "Opslaan" saves
 * them.
 */
const SurveySettingsDialog = ({
	// Whether the dialog is open.
	open,
	// The draft whose settings it changes, kept up to date by its query.
	survey,
	// Called when it closes, also once the settings are saved.
	onClose,
}) => {
	const saveSettings = useSaveSurveySettings();
	// What the dialog holds while the settings are changed.
	// title: The survey's title.
	// fillModes: The ways it can be filled in.
	// closesOn: The closing day as yyyy-mm-dd, as the date field gives it.
	const [draft, setDraft] = useState();
	// What is typed over the survey's own settings; none while the dialog is closed.
	const settings = open
		? draft ?? {
			title: survey.title,
			fillModes: survey.fill_modes,
			closesOn: survey.closes_on,
		}
		: undefined;
	const isComplete = settings !== undefined && settings.title.trim() !== '' && settings.fillModes.length > 0 && settings.closesOn !== '';

	// Clears what was typed, so the dialog opens with the survey's own settings next time.
	const close = () => {
		setDraft(undefined);
		onClose();
	};

	// While its own save runs the dialog stays open: closed and opened again it would show the settings from before that
	// save, and saving those would undo it.
	const handleClose = () => {
		if (!saveSettings.isPending) {
			close();
		}
	};

	const handleSave = () => {
		if (!settings) {
			return;
		}

		saveSettings.mutate({
			surveyId: survey.id,
			change: {
				title: settings.title.trim(),
				fill_modes: settings.fillModes,
				closes_on: settings.closesOn,
			},
		}, { onSuccess: close });
	};

	return (
		<Modal
			open={open}
			className="survey-settings-dialog"
			onClose={handleClose}
			title="Instellingen"
			text="Tot je hem verstuurt, kun je alles nog aanpassen."
			confirmLabel="Opslaan"
			isConfirmDisabled={!isComplete}
			onConfirm={handleSave}
		>
			{settings && (
				<>
					<Field label="Titel">
						<TextInput
							required
							maxLength={TITLE_MAX_LENGTH}
							value={settings.title}
							onValueChange={(value) => setDraft({
								...settings,
								title: value,
							})}
						/>
					</Field>
					<FieldSet legend="Invullen">
						<CheckboxGroup
							ariaLabel="Invullen"
							variant="row"
							value={settings.fillModes}
							onValueChange={(values) => setDraft({
								...settings,
								fillModes: values,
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
							icon="calendar"
							required
							value={settings.closesOn}
							onValueChange={(value) => setDraft({
								...settings,
								closesOn: value,
							})}
						/>
					</Field>
				</>
			)}
		</Modal>
	);
};

export default SurveySettingsDialog;
