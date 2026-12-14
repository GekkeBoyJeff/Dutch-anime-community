// SurveyEditor is the editor of a survey draft: the questions on the left, each on a page of its own and with a ⋯ menu,
// and its settings on the right. Every change saves the draft's pages as a whole. Its page holds the header with
// "Voorbeeld" and "Versturen".

import { useState } from 'react';

import { useSaveSurveyPages, useSaveSurveySettings } from '@/data/surveys/surveys';
import { formatDate } from '@/lib/formatDates';
import { splitLines } from '@/lib/splitLines';
import { describeFillModes } from '@/lib/surveys/fillModes';
import type { StoredSurveyPage, SurveyQuestion } from '@/lib/surveys/surveyPages';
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
	// Its pages in order, each with one question.
	pages: StoredSurveyPage[];
	// Shows the ⋯ menus, "Vraag toevoegen" and the settings' edit button. Without edit access to "Inhoud" the draft is
	// only read.
	canEdit: boolean;
};

// The longest open answer the fill-in page takes.
const OPEN_ANSWER_LENGTH = 2000;

// What "Vraag toevoegen" starts with: a required question with one choice.
const EMPTY_QUESTION: SurveyQuestionDraft = {
	kind: 'single',
	title: '',
	itemLines: '',
	isRequired: true,
};

// The question as it is saved, from what the dialog holds: choices only for a choice question (send_survey() refuses
// them on the other kinds), a score from 1 to 5, and an open answer of several lines, as the fill-in page shows them.
const buildQuestion = (draft: SurveyQuestionDraft, key: string): SurveyQuestion => {
	const question: SurveyQuestion = {
		key,
		kind: draft.kind,
		title: draft.title.trim(),
		isRequired: draft.isRequired,
		items: [],
		followUps: [],
	};

	if (draft.kind === 'single' || draft.kind === 'multiple') {
		return {
			...question,
			items: splitLines(draft.itemLines),
		};
	}

	if (draft.kind === 'rating') {
		return {
			...question,
			scaleMax: 5,
		};
	}

	if (draft.kind === 'open') {
		return {
			...question,
			isLong: true,
			maxLength: OPEN_ANSWER_LENGTH,
		};
	}

	return question;
};

// A copy of a page right under it: the same questions, with keys of their own, because every key is used once in a
// survey.
const copyPage = (page: StoredSurveyPage): StoredSurveyPage => ({
	...page,
	key: crypto.randomUUID(),
	questions: page.questions.map((question) => ({
		...question,
		key: crypto.randomUUID(),
		followUps: question.followUps.map((followUp) => ({
			...followUp,
			key: crypto.randomUUID(),
		})),
	})),
});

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
	pages,
	canEdit,
}: SurveyEditorProps) => {
	const [questionDraft, setQuestionDraft] = useState<SurveyQuestionDraft>();
	const [settingsDraft, setSettingsDraft] = useState<SurveySettingsDraft>();
	// The pages as the last change left them, over the loaded ones until that save has loaded them again, so a change
	// made right after another starts from it.
	const [pagesDraft, setPagesDraft] = useState<StoredSurveyPage[]>();
	const savePages = useSaveSurveyPages();
	const saveSettings = useSaveSurveySettings();
	const currentPages = pagesDraft ?? pages;
	const questions = currentPages.flatMap((page) => page.questions);

	// The place of the page a question is on.
	const findPagePlace = (question: SurveyQuestion) => currentPages.findIndex((page) => page.questions.some((each) => each.key === question.key));

	// Shows the change at once and saves it. mutate's onSuccess runs only for the last of several quick saves, so the
	// loaded pages show again (and the question dialog, when open, closes) once the last one is saved and loaded.
	const changePages = (changedPages: StoredSurveyPage[], success?: string) => {
		setPagesDraft(changedPages);
		savePages.mutate({
			surveyId: survey.id,
			pages: changedPages,
			success,
		}, {
			onSuccess: () => {
				setPagesDraft(undefined);
				setQuestionDraft(undefined);
			},
		});
	};

	const handleEditQuestion = (question: SurveyQuestion) => setQuestionDraft({
		key: question.key,
		kind: question.kind,
		title: question.title,
		itemLines: question.items.join('\n'),
		isRequired: question.isRequired,
	});

	// A changed question stays on its page; a new one gets a page of its own at the end.
	const handleSaveQuestion = () => {
		if (!questionDraft) {
			return;
		}

		const { key } = questionDraft;

		if (key) {
			changePages(currentPages.map((page) => ({
				...page,
				questions: page.questions.map((question) => (question.key === key ? buildQuestion(questionDraft, key) : question)),
			})));
			return;
		}

		const newPage: StoredSurveyPage = {
			key: crypto.randomUUID(),
			title: '',
			questions: [buildQuestion(questionDraft, crypto.randomUUID())],
		};

		changePages([...currentPages, newPage]);
	};

	// Swaps a question's page with the one before it ("Eerder") or after it ("Later").
	const handleMove = (question: SurveyQuestion, step: -1 | 1) => {
		const place = findPagePlace(question);
		const page = currentPages[place];
		const otherPage = currentPages[place + step];

		if (!page || !otherPage) {
			return;
		}

		changePages(currentPages.with(place, otherPage).with(place + step, page));
	};

	const handleCopy = (question: SurveyQuestion) => {
		const place = findPagePlace(question);
		const page = currentPages[place];

		if (!page) {
			return;
		}

		changePages(currentPages.toSpliced(place + 1, 0, copyPage(page)), 'De kopie staat eronder.');
	};

	// A page left without questions goes with its last one.
	const handleRemove = (question: SurveyQuestion) => {
		const remainingPages = currentPages
			.map((page) => ({
				...page,
				questions: page.questions.filter((each) => each.key !== question.key),
			}))
			.filter((page) => page.questions.length > 0);

		changePages(remainingPages, `${question.title} is uit de enquête.`);
	};

	// The ⋯ menu of a question: change it, move it up or down, copy it or remove it.
	const buildQuestionMenu = (question: SurveyQuestion): MenuItem[] => [
		{
			label: 'Aanpassen',
			icon: 'edit',
			onClick: () => handleEditQuestion(question),
		},
		{
			label: 'Eerder',
			icon: 'arrow-up',
			onClick: () => handleMove(question, -1),
		},
		{
			label: 'Later',
			icon: 'arrow-down',
			onClick: () => handleMove(question, 1),
		},
		{
			label: 'Dupliceren',
			icon: 'copy',
			onClick: () => handleCopy(question),
		},
		{
			label: 'Verwijderen',
			icon: 'trash',
			isDanger: true,
			onClick: () => handleRemove(question),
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
								icon="plus"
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
