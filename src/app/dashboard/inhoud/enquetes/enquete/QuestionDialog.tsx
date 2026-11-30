'use client';

// 'use client' makes this dialog also run in the browser: it passes every change in its fields on to the editor.

import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import Switch from '@/materials/forms/Switch/Switch';
import TextArea from '@/materials/forms/TextArea/TextArea';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { Database } from '@/types/database.types';

// "Vraag toevoegen" in a survey: the kind of question first, then the question. A choice question also gets its
// options, one per line, and every question can be made "niet verplicht". The same dialog changes a question
// ("Aanpassen" in its ⋯ menu).

type QuestionKind = Database['public']['Enums']['survey_question_kind'];

// What the dialog holds while a question is added or changed.
export type QuestionDraft = {
	// The question being changed; undefined for a new one.
	id?: number;
	kind: QuestionKind;
	title: string;
	// The options of a choice question, one per line, as they are typed.
	options: string;
	isRequired: boolean;
};

type QuestionDialogProps = {
	// The question in the dialog. Defaults to none: the dialog is closed.
	draft?: QuestionDraft;
	// Called on every change in the dialog.
	onDraftChange: (draft: QuestionDraft) => void;
	// Called by "Toevoegen" or "Opslaan".
	onSave: () => void;
	// Called by "Annuleren", the cross and Escape.
	onClose: () => void;
};

// The four kinds of question, as cards to pick from.
const KIND_OPTIONS = [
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

// The typed options as a list: one per line, without empty lines and spaces around them.
export const splitOptions = (typed: string): string[] => typed
	.split('\n')
	.map((option) => option.trim())
	.filter((option) => option !== '');

// Whether the question can be saved: it has a question, and a choice question has at least two options (the database
// refuses fewer).
const isComplete = (draft: QuestionDraft): boolean => {
	if (draft.title.trim() === '') {
		return false;
	}

	if (draft.kind === 'single' || draft.kind === 'multiple') {
		return splitOptions(draft.options).length >= 2;
	}

	return true;
};

const QuestionDialog = ({
	draft,
	onDraftChange,
	onSave,
	onClose,
}: QuestionDialogProps) => {
	const isChoice = draft?.kind === 'single' || draft?.kind === 'multiple';

	return (
		<Modal
			open={draft !== undefined}
			onOpenChange={(isOpen) => !isOpen && onClose()}
			title={draft?.id ? 'Vraag aanpassen' : 'Vraag toevoegen'}
			text="Leden krijgen de vragen één voor één, in deze volgorde."
			confirmLabel={draft?.id ? 'Opslaan' : 'Toevoegen'}
			isConfirmDisabled={!draft || !isComplete(draft)}
			onConfirm={onSave}
			size="wide"
			content={draft && (
				<div className="content-form">
					<RadioGroup
						ariaLabel="Soort vraag"
						variant="card"
						columns={4}
						options={KIND_OPTIONS}
						value={draft.kind}
						onValueChange={(kind) => onDraftChange({
							...draft,
							kind: kind as QuestionKind,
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
								value={draft.options}
								onChange={(change) => onDraftChange({
									...draft,
									options: change.target.value,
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
				</div>
			)}
		/>
	);
};

export default QuestionDialog;
