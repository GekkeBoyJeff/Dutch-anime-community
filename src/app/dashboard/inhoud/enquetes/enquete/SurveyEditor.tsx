'use client';

// 'use client' makes this component also run in the browser: it saves every change to the concept there.

import { usePathname } from 'next/navigation';
import { useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { SITE_HOST } from '@/lib/loadContent';
import { getSupabase } from '@/lib/supabase';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import { notify } from '@/materials/components/Notification/Notification';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import SendSurveyDialog from '@/materials/dashboard/SendSurveyDialog/SendSurveyDialog';
import type { Database } from '@/types/database.types';

import PreviewScreen from '../../PreviewScreen';

import type { QuestionDraft } from './QuestionDialog';
import QuestionDialog, { splitOptions } from './QuestionDialog';
import QuestionList from './QuestionList';
import type { SettingsDraft } from './SettingsDialog';
import SettingsDialog, { describeFillModes } from './SettingsDialog';

// The editor of a survey concept: the questions on the left, each with a ⋯ menu, and its settings on the right.
// "Voorbeeld" shows the fill-in page as a member gets it; "Versturen" opens the dialog that sends it.

type Survey = Database['public']['Tables']['surveys']['Row'];
type SurveyQuestion = Database['public']['Tables']['survey_questions']['Row'];
type SurveyAudience = Database['public']['Enums']['survey_audience'];

type SurveyEditorProps = {
	// The concept.
	survey: Survey;
	// Its questions, in order.
	questions: SurveyQuestion[];
	// Shows the buttons, the ⋯ menus and "Vraag toevoegen". Without edit access to "Inhoud" the concept is only read.
	canEdit: boolean;
	// Called after every change, so the page loads the survey again (after "Versturen" it shows the results).
	onChange: () => void;
};

// The closing day, "30 november". It is read at noon (T12:00:00), so it stays the same day in any time zone.
const CLOSING_DAY_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'long',
});

// What "Vraag toevoegen" starts with: a required question with one choice.
const EMPTY_QUESTION: QuestionDraft = {
	kind: 'single',
	title: '',
	options: '',
	isRequired: true,
};

// The toast for a change the database did not take.
const showError = () => notify({
	title: 'Dat lukte niet. Probeer het opnieuw.',
	type: 'error',
});

// A concept only changes here; once sent, the database keeps it as it is.
const SurveyEditor = ({
	survey,
	questions,
	canEdit,
	onChange,
}: SurveyEditorProps) => {
	const pathname = usePathname();
	const { modules, ownModule } = useDashboard();
	const [questionDraft, setQuestionDraft] = useState<QuestionDraft>();
	const [settingsDraft, setSettingsDraft] = useState<SettingsDraft>();
	const [isSendOpen, setIsSendOpen] = useState(false);
	const [staffCount, setStaffCount] = useState<number>();
	const [isPreviewOpen, setIsPreviewOpen] = useState(false);
	const supabase = getSupabase();
	// A new question goes at the end: one place after the last.
	const nextPosition = questions.length > 0 ? Math.max(...questions.map((question) => question.position)) + 1 : 1;

	const handleEditQuestion = (question: SurveyQuestion) => setQuestionDraft({
		id: question.id,
		kind: question.kind,
		title: question.title,
		options: question.options.join('\n'),
		isRequired: question.is_required,
	});

	const handleSaveQuestion = async () => {
		if (!questionDraft) {
			return;
		}

		const isChoice = questionDraft.kind === 'single' || questionDraft.kind === 'multiple';
		const values = {
			kind: questionDraft.kind,
			title: questionDraft.title.trim(),
			// Only a choice question has options; the database refuses them on the other kinds.
			options: isChoice ? splitOptions(questionDraft.options) : [],
			is_required: questionDraft.isRequired,
		};
		const { error } = questionDraft.id
			? await supabase.from('survey_questions').update(values).eq('id', questionDraft.id)
			: await supabase.from('survey_questions').insert({
				...values,
				survey_id: survey.id,
				position: nextPosition,
			});

		if (error) {
			showError();
			return;
		}

		setQuestionDraft(undefined);
		onChange();
	};

	// Swaps the place of a question with its neighbour, so it moves one up ("Eerder") or down ("Later").
	const handleMove = async (index: number, step: -1 | 1) => {
		const question = questions[index];
		const other = questions[index + step];

		if (!question || !other) {
			return;
		}

		const first = await supabase.from('survey_questions').update({ position: other.position }).eq('id', question.id);
		const second = await supabase.from('survey_questions').update({ position: question.position }).eq('id', other.id);

		if (first.error || second.error) {
			showError();
		}

		onChange();
	};

	// The copy goes right under the original: every question after it moves one place down first.
	const handleDuplicate = async (question: SurveyQuestion) => {
		const later = questions.filter((other) => other.position > question.position);
		const moves = await Promise.all(later.map((other) => supabase
			.from('survey_questions')
			.update({ position: other.position + 1 })
			.eq('id', other.id)));

		if (moves.some((move) => move.error)) {
			showError();
			onChange();
			return;
		}

		const { error } = await supabase.from('survey_questions').insert({
			survey_id: survey.id,
			position: question.position + 1,
			kind: question.kind,
			title: question.title,
			options: question.options,
			is_required: question.is_required,
		});

		if (error) {
			showError();
			onChange();
			return;
		}

		notify({ title: 'De kopie staat eronder.' });
		onChange();
	};

	const handleRemove = async (question: SurveyQuestion) => {
		const { error } = await supabase.from('survey_questions').delete().eq('id', question.id);

		if (error) {
			showError();
			return;
		}

		notify({ title: `${question.title} is uit de enquête.` });
		onChange();
	};

	const handleSaveSettings = async () => {
		if (!settingsDraft) {
			return;
		}

		const { error } = await supabase
			.from('surveys')
			.update({
				title: settingsDraft.title.trim(),
				fill_modes: settingsDraft.fillModes,
				closes_on: settingsDraft.closesOn,
			})
			.eq('id', survey.id);

		if (error) {
			showError();
			return;
		}

		setSettingsDraft(undefined);
		onChange();
	};

	const handleOpenSend = async () => {
		if (questions.length === 0) {
			notify({
				title: 'Voeg eerst een vraag toe.',
				type: 'error',
			});
			return;
		}

		setIsPreviewOpen(false);
		setIsSendOpen(true);

		// The size of the staff, for the third choice. Only the number: the redactie may not read the members themselves.
		const { data, error } = await supabase.rpc('count_staff');

		if (!error) {
			setStaffCount(data);
		}
	};

	// send_survey checks it all again: a concept, at least one question, the closing day not over.
	const handleSend = async (audience: SurveyAudience) => {
		const { error } = await supabase.rpc('send_survey', {
			target_survey: survey.id,
			audience,
		});

		if (error) {
			notify({
				title: 'Niet verstuurd. Staat de sluitdatum nog in de toekomst?',
				type: 'error',
			});
			return;
		}

		setIsSendOpen(false);
		notify({ title: 'Verstuurd. Deel de link ook zelf.' });
		onChange();
	};

	return (
		<>
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={pathname}
				title={survey.title}
				// A concept is still being made, so the breadcrumb ends in "Nieuw": "Inhoud › Enquêtes › Nieuw".
				crumb="Nieuw"
				tag={{ value: 'Concept' }}
				actions={[
					{
						value: 'Voorbeeld',
						variant: 'outline',
						icon: 'eye',
						iconPosition: 'end',
						onClick: () => setIsPreviewOpen(true),
					},
					{
						value: 'Versturen',
						onClick: handleOpenSend,
					},
				]}
			/>

			<Columns>
				<Column
					span={{
						default: 12,
						desktop: 8,
					}}
				>
					<section className="content-card">
						<h2 className="title is-h4">Vragen</h2>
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
										onClick: () => handleDuplicate(question),
									},
									{
										label: 'Verwijderen',
										icon: 'trash',
										isDanger: true,
										onClick: () => handleRemove(question),
									},
								]
								: undefined}
						/>
						{canEdit && (
							<button
								type="button"
								className="survey-questions-add"
								onClick={() => setQuestionDraft(EMPTY_QUESTION)}
							>
								<Icon name="plus" />
								Vraag toevoegen
							</button>
						)}
					</section>
				</Column>
				<Column
					span={{
						default: 12,
						desktop: 4,
					}}
				>
					<section className="content-card">
						<div className="survey-settings-head">
							<h2 className="title is-h4">Instellingen</h2>
							{canEdit && (
								<Button
									variant="outline"
									size="nav"
									icon="edit"
									ariaLabel="Instellingen aanpassen"
									onClick={() => setSettingsDraft({
										title: survey.title,
										fillModes: survey.fill_modes,
										closesOn: survey.closes_on,
									})}
								/>
							)}
						</div>
						<dl className="survey-settings">
							<div className="survey-settings-row">
								<dt>Invullen</dt>
								<dd>{describeFillModes(survey.fill_modes)}</dd>
							</div>
							<div className="survey-settings-row">
								<dt>Sluit</dt>
								<dd>{CLOSING_DAY_FORMAT.format(new Date(`${survey.closes_on}T12:00:00`))}</dd>
							</div>
							<div className="survey-settings-row">
								<dt>Resultaten</dt>
								<dd>Voor de redactie</dd>
							</div>
						</dl>
					</section>
				</Column>
			</Columns>

			<QuestionDialog
				draft={questionDraft}
				onDraftChange={setQuestionDraft}
				onSave={handleSaveQuestion}
				onClose={() => setQuestionDraft(undefined)}
			/>

			<SettingsDialog
				draft={settingsDraft}
				onDraftChange={setSettingsDraft}
				onSave={handleSaveSettings}
				onClose={() => setSettingsDraft(undefined)}
			/>

			<SendSurveyDialog
				title={survey.title}
				questionCount={questions.length}
				items={[
					{
						value: 'everyone',
						label: 'Alle leden',
						description: 'Iedereen',
						icon: 'users',
					},
					{
						value: 'meetup_visitors',
						label: 'Wie naar een meetup kwam',
						description: 'Dit jaar',
						icon: 'calendar',
					},
					{
						value: 'staff',
						label: 'De staff',
						description: staffCount === undefined ? 'Stand-staff en hoger' : `${staffCount} mensen`,
						icon: 'users',
					},
				]}
				url={`https://${SITE_HOST}/e/?id=${survey.id}`}
				fillModes={survey.fill_modes}
				closingDay={CLOSING_DAY_FORMAT.format(new Date(`${survey.closes_on}T12:00:00`))}
				open={isSendOpen}
				onOpenChange={setIsSendOpen}
				onSend={handleSend}
			/>

			{isPreviewOpen && (
				<PreviewScreen
					src={`/e/?id=${survey.id}`}
					title={survey.title}
					action={canEdit
						? {
							value: 'Versturen',
							variant: 'secondary',
							onClick: handleOpenSend,
						}
						: undefined}
					onClose={() => setIsPreviewOpen(false)}
				/>
			)}
		</>
	);
};

export default SurveyEditor;
