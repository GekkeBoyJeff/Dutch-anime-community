import { useState } from 'react';

import {
	useAddQuestion,
	useChangeQuestion,
	useCopyQuestion,
	useMoveQuestion,
	useRemoveQuestion,
	useSaveSurveySettings,
} from '@/data/surveys/surveys';
import { formatDate } from '@/lib/formatDates';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import type { QuestionDraft } from '@/materials/dashboard/surveys/QuestionDialog/QuestionDialog';
import QuestionDialog, { splitLines } from '@/materials/dashboard/surveys/QuestionDialog/QuestionDialog';
import QuestionList from '@/materials/dashboard/surveys/QuestionList/QuestionList';
import type { SettingsDraft } from '@/materials/dashboard/surveys/SurveySettingsDialog/SurveySettingsDialog';
import SurveySettingsDialog, { describeFillModes } from '@/materials/dashboard/surveys/SurveySettingsDialog/SurveySettingsDialog';
import type { Tables } from '@/types/database.types';

// The editor of a survey draft: the questions on the left, each with a ⋯ menu, and its settings on the right. Its
// page holds the header with "Voorbeeld" and "Versturen".

type SurveyEditorProps = {
	// The draft.
	survey: Tables<'surveys'>;
	// Its questions, in order.
	questions: Tables<'survey_questions'>[];
	// Shows the ⋯ menus, "Vraag toevoegen" and the settings' edit button. Without edit access to "Inhoud" the draft is
	// only read.
	canEdit: boolean;
};

// What "Vraag toevoegen" starts with: a required question with one choice.
const EMPTY_QUESTION: QuestionDraft = {
	kind: 'single',
	title: '',
	itemLines: '',
	isRequired: true,
};

// A draft only changes here; once sent, the database keeps it as it is.
const SurveyEditor = ({
	survey,
	questions,
	canEdit,
}: SurveyEditorProps) => {
	const [questionDraft, setQuestionDraft] = useState<QuestionDraft>();
	const [settingsDraft, setSettingsDraft] = useState<SettingsDraft>();
	const addQuestion = useAddQuestion();
	const changeQuestion = useChangeQuestion();
	const moveQuestion = useMoveQuestion();
	const copyQuestion = useCopyQuestion();
	const removeQuestion = useRemoveQuestion();
	const saveSettings = useSaveSurveySettings();
	// A new question goes at the end: one place after the last.
	const nextPosition = questions.length > 0 ? Math.max(...questions.map((question) => question.position)) + 1 : 1;
	const closeQuestionDialog = { onSuccess: () => setQuestionDraft(undefined) };

	const handleEditQuestion = (question: Tables<'survey_questions'>) => setQuestionDraft({
		id: question.id,
		kind: question.kind,
		title: question.title,
		itemLines: question.items.join('\n'),
		isRequired: question.is_required,
	});

	const handleSaveQuestion = () => {
		if (!questionDraft) {
			return;
		}

		const isChoice = questionDraft.kind === 'single' || questionDraft.kind === 'multiple';
		const values = {
			kind: questionDraft.kind,
			title: questionDraft.title.trim(),
			// Only a choice question has choices; the database refuses them on the other kinds.
			items: isChoice ? splitLines(questionDraft.itemLines) : [],
			is_required: questionDraft.isRequired,
		};

		if (questionDraft.id) {
			changeQuestion.mutate({
				questionId: questionDraft.id,
				change: values,
			}, closeQuestionDialog);
			return;
		}

		addQuestion.mutate({
			...values,
			survey_id: survey.id,
			position: nextPosition,
		}, closeQuestionDialog);
	};

	// Swaps the place of a question with its neighbour, so it moves one up ("Eerder") or down ("Later").
	const handleMove = (index: number, step: -1 | 1) => {
		const question = questions[index];
		const other = questions[index + step];

		if (!question || !other) {
			return;
		}

		moveQuestion.mutate({
			question,
			other,
		});
	};

	const handleSaveSettings = () => {
		if (!settingsDraft) {
			return;
		}

		saveSettings.mutate({
			surveyId: survey.id,
			change: {
				title: settingsDraft.title.trim(),
				fill_modes: settingsDraft.fillModes,
				closes_on: settingsDraft.closesOn,
			},
		}, { onSuccess: () => setSettingsDraft(undefined) });
	};

	return (
		<>
			<Columns>
				<Column
					span={{
						default: 12,
						desktop: 8,
					}}
				>
					<Card
						variant="outline"
						title="Vragen"
					>
						{questions.length === 0 && <p className="body is-small">Nog geen vragen.</p>}
						<QuestionList
							items={questions}
							menuFor={canEdit
								? (question, index) => [
									{
										label: 'Aanpassen',
										icon: 'edit',
										onClick: () => handleEditQuestion(question),
									},
									{
										label: 'Eerder',
										icon: 'arrow-up',
										onClick: () => handleMove(index, -1),
									},
									{
										label: 'Later',
										icon: 'arrow-down',
										onClick: () => handleMove(index, 1),
									},
									{
										label: 'Dupliceren',
										icon: 'copy',
										onClick: () => copyQuestion.mutate({
											question,
											questions,
										}),
									},
									{
										label: 'Verwijderen',
										icon: 'trash',
										isDanger: true,
										onClick: () => removeQuestion.mutate(question),
									},
								]
								: undefined}
						/>
						{canEdit && (
							<Button
								variant="dashed"
								size="small"
								icon="plus"
								iconPosition="start"
								value="Vraag toevoegen"
								isWide
								onClick={() => setQuestionDraft(EMPTY_QUESTION)}
							/>
						)}
					</Card>
				</Column>
				<Column
					span={{
						default: 12,
						desktop: 4,
					}}
				>
					<Card
						variant="outline"
						title="Instellingen"
						action={canEdit
							? {
								icon: 'edit',
								ariaLabel: 'Instellingen aanpassen',
								onClick: () => setSettingsDraft({
									title: survey.title,
									fillModes: survey.fill_modes,
									closesOn: survey.closes_on,
								}),
							}
							: undefined}
					>
						<dl className="survey-settings">
							<div className="survey-settings-row">
								<dt className="survey-settings-label">Invullen</dt>
								<dd className="survey-settings-value">{describeFillModes(survey.fill_modes)}</dd>
							</div>
							<div className="survey-settings-row">
								<dt className="survey-settings-label">Sluit</dt>
								<dd className="survey-settings-value">{formatDate(survey.closes_on, 'day')}</dd>
							</div>
							<div className="survey-settings-row">
								<dt className="survey-settings-label">Resultaten</dt>
								<dd className="survey-settings-value">Voor de redactie</dd>
							</div>
						</dl>
					</Card>
				</Column>
			</Columns>

			<QuestionDialog
				draft={questionDraft}
				onDraftChange={setQuestionDraft}
				onSave={handleSaveQuestion}
				onClose={() => setQuestionDraft(undefined)}
			/>

			<SurveySettingsDialog
				draft={settingsDraft}
				onDraftChange={setSettingsDraft}
				onSave={handleSaveSettings}
				onClose={() => setSettingsDraft(undefined)}
			/>
		</>
	);
};

export default SurveyEditor;
