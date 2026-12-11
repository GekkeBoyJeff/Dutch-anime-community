// SurveyQuestionDialog is "Vraag toevoegen" in a survey: the kind of question first, then the question. A choice
// question also gets its choices, one per line, and every question can be made "niet verplicht". The same dialog
// changes a question ("Aanpassen" in its ⋯ menu).

import { splitLines } from '@/lib/splitLines';
import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import Switch from '@/materials/forms/Switch/Switch';
import TextArea from '@/materials/forms/TextArea/TextArea';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { Enums } from '@/types/database.types';

// What the dialog holds while a question is added or changed.
export type SurveyQuestionDraft = {
	// The question being changed; undefined for a new one.
	id?: number;
	// The kind of question: one choice, more choices, a score or open.
	kind: Enums<'survey_question_kind'>;
	// The question as it is asked.
	title: string;
	// The choices of a choice question, one per line, as they are typed.
	itemLines: string;
	// Whether the question must be answered.
	isRequired: boolean;
};

export type SurveyQuestionDialogProps = {
	// The question in the dialog. Defaults to none: the dialog is closed.
	draft?: SurveyQuestionDraft;
	// Called on every change in the dialog.
	onDraftChange: (draft: SurveyQuestionDraft) => void;
	// Called by "Toevoegen" or "Opslaan".
	onSave: () => void;
	// Called when it closes.
	onClose: () => void;
};

// The four kinds of question, as cards to pick from.
const QUESTION_KINDS = [
	{
		value: 'single',
		label: 'Eén keuze',
		description: 'Rondjes',
		icon: 'success' as const,
	},
	{
		value: 'multiple',
		label: 'Meer keuzes',
		description: 'Vinkjes',
		icon: 'list' as const,
	},
	{
		value: 'rating',
		label: 'Cijfer',
		description: '1 tot 5',
		icon: 'star' as const,
	},
	{
		value: 'open',
		label: 'Open vraag',
		description: 'Een tekstvak',
		icon: 'edit' as const,
	},
];

// Whether the question can be saved: it has a question, and a choice question has at least two choices (the database
// refuses fewer).
const isComplete = (draft: SurveyQuestionDraft): boolean => {
	if (draft.title.trim() === '') {
		return false;
	}

	if (draft.kind === 'single' || draft.kind === 'multiple') {
		return splitLines(draft.itemLines).length >= 2;
	}

	return true;
};

const SurveyQuestionDialog = ({
	draft,
	onDraftChange,
	onSave,
	onClose,
}: SurveyQuestionDialogProps) => {
	const isChoice = draft?.kind === 'single' || draft?.kind === 'multiple';

	return (
		<Modal
			open={draft !== undefined}
			onClose={onClose}
			title={draft?.id ? 'Vraag aanpassen' : 'Vraag toevoegen'}
			text="Leden krijgen de vragen één voor één, in deze volgorde."
			confirmLabel={draft?.id ? 'Opslaan' : 'Toevoegen'}
			isConfirmDisabled={!draft || !isComplete(draft)}
			onConfirm={onSave}
			size="wide"
		>
			{draft && (
				<>
					<RadioGroup
						ariaLabel="Soort vraag"
						variant="card"
						columns={4}
						items={QUESTION_KINDS}
						value={draft.kind}
						onValueChange={(kind) => onDraftChange({
							...draft,
							kind: kind as Enums<'survey_question_kind'>,
						})}
					/>
					<Field label="Vraag">
						<TextInput
							size="small"
							required
							maxLength={200}
							value={draft.title}
							onChange={(change) => onDraftChange({
								...draft,
								title: change.target.value,
							})}
						/>
					</Field>
					{isChoice && (
						<Field
							label="Opties"
							description="Eén per regel, minstens twee."
						>
							<TextArea
								size="small"
								rows={5}
								value={draft.itemLines}
								onChange={(change) => onDraftChange({
									...draft,
									itemLines: change.target.value,
								})}
							/>
						</Field>
					)}
					<Switch
						label="Verplicht"
						description="Uit: wie invult, mag de vraag overslaan."
						checked={draft.isRequired}
						onCheckedChange={(isRequired) => onDraftChange({
							...draft,
							isRequired,
						})}
					/>
				</>
			)}
		</Modal>
	);
};

export default SurveyQuestionDialog;
