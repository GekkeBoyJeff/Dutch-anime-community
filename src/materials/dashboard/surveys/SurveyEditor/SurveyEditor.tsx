// SurveyEditor is the editor of a survey draft: the questions on the left, each with a ⋯ menu, and its settings on the
// right. Its page holds the header with "Voorbeeld" and "Versturen".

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
import { splitLines } from '@/lib/splitLines';
import { describeFillModes } from '@/lib/surveys/fillModes';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import FactList from '@/materials/components/FactList/FactList';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import SurveyQuestionDialog from '@/materials/dashboard/surveys/SurveyQuestionDialog/SurveyQuestionDialog';
import type { SurveyQuestionDraft } from '@/materials/dashboard/surveys/SurveyQuestionDialog/SurveyQuestionDialog';
import SurveyQuestionList from '@/materials/dashboard/surveys/SurveyQuestionList/SurveyQuestionList';
import SurveySettingsDialog from '@/materials/dashboard/surveys/SurveySettingsDialog/SurveySettingsDialog';
import type { SurveySettingsDraft } from '@/materials/dashboard/surveys/SurveySettingsDialog/SurveySettingsDialog';
import type { Tables } from '@/types/database.types';

export type SurveyEditorProps = {
	// The draft.
	survey: Tables<'surveys'>;
	// Its questions, in order.
	questions: Tables<'survey_questions'>[];
	// Shows the ⋯ menus, "Vraag toevoegen" and the settings' edit button. Without edit access to "Inhoud" the draft is
	// only read.
	canEdit: boolean;
};

// What "Vraag toevoegen" starts with: a required question with one choice.
const EMPTY_QUESTION: SurveyQuestionDraft = {
	kind: 'single',
	title: '',
	itemLines: '',
	isRequired: true,
};

type SurveySettingsCardProps = {
	// The draft, with its ways to fill it in and its closing day.
	survey: Tables<'surveys'>;
	// Shows the pencil that opens "Instellingen".
	canEdit: boolean;
	// Opens "Instellingen".
	onEdit: () => void;
};

// The card "Instellingen": how the survey is filled in, when it closes and who sees the results.
const SurveySettingsCard = ({
	survey,
	canEdit,
	onEdit,
}: SurveySettingsCardProps) => (
	<Card
		variant="outline"
		title="Instellingen"
		action={canEdit
			? {
				icon: 'edit',
				ariaLabel: 'Instellingen aanpassen',
				onClick: onEdit,
			}
			: undefined}
	>
		<FactList
			variant="end-value"
			items={[
				{
					label: 'Invullen',
					value: describeFillModes(survey.fill_modes),
				},
				{
					label: 'Sluit',
					value: formatDate(survey.closes_on, 'day'),
				},
				{
					label: 'Resultaten',
					value: 'Voor de redactie',
				},
			]}
		/>
	</Card>
);

// A draft only changes here; once sent, the database keeps it as it is.
const SurveyEditor = ({
	survey,
	questions,
	canEdit,
}: SurveyEditorProps) => {
	const [questionDraft, setQuestionDraft] = useState<SurveyQuestionDraft>();
	const [settingsDraft, setSettingsDraft] = useState<SurveySettingsDraft>();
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

	// The ⋯ menu of a question: change it, move it up or down, copy it or remove it.
	const buildQuestionMenu = (question: Tables<'survey_questions'>, index: number): MenuItem[] => [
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
	];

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
						<SurveyQuestionList
							items={questions}
							getMenuItems={canEdit ? buildQuestionMenu : undefined}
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
					<SurveySettingsCard
						survey={survey}
						canEdit={canEdit}
						onEdit={() => setSettingsDraft({
							title: survey.title,
							fillModes: survey.fill_modes,
							closesOn: survey.closes_on,
						})}
					/>
				</Column>
			</Columns>

			<SurveyQuestionDialog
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
