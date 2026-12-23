'use client';

// SurveyEditorPage is the editor of a survey draft over the whole screen, at /dashboard/inhoud/enquetes/bewerken/?id=…:
// a bar with the way back, the title, whether it is saved, what stops it from being sent, "Doorlopen" and "Versturen";
// from the desktop width the pages on a canvas, below it the pages as a list. Every change is saved a moment after it
// is made, and can be taken back.

import { useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { BELOW_DESKTOP_QUERY } from '@/design-system/breakpoints.mjs';
import { useDashboard } from '@/hooks/useDashboard';
import { useEditHistory } from '@/hooks/useEditHistory';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { buildSiteUrl } from '@/lib/buildSiteUrl';
import { hasEditAccess } from '@/lib/dashboardModules';
import { notify } from '@/lib/notify';
import { buildSurveyFillUrl, buildSurveyPageUrl, SURVEYS_URL } from '@/lib/urls/buildSurveyUrls';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import IconMark from '@/materials/basics/IconMark/IconMark';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Title from '@/materials/basics/Title/Title';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import EditorBar from '@/materials/dashboard/EditorBar/EditorBar';
import SendSurveyDialog from '@/modules/surveys/components/SendSurveyDialog/SendSurveyDialog';
import type { SendSurveyAudience } from '@/modules/surveys/components/SendSurveyDialog/SendSurveyDialog';
import SurveyCanvas from '@/modules/surveys/components/SurveyCanvas/SurveyCanvas';
import SurveyPageList from '@/modules/surveys/components/SurveyPageList/SurveyPageList';
import SurveySettingsDialog from '@/modules/surveys/components/SurveySettingsDialog/SurveySettingsDialog';
import type { SurveySettingsDraft } from '@/modules/surveys/components/SurveySettingsDialog/SurveySettingsDialog';
import SurveyWalkthrough from '@/modules/surveys/components/SurveyWalkthrough/SurveyWalkthrough';
import {
	loadSurveyAudiences,
	surveyEditorQuery,
	useSaveSurveySettings,
	useSendSurvey,
	useSurveyPagesAutosave,
} from '@/modules/surveys/data/surveys';
import { describeFillModes } from '@/modules/surveys/lib/fillModes';
import type { SurveyProblem } from '@/modules/surveys/lib/findSurveyProblems';
import { findSurveyProblems, isSurveyRuleProblem } from '@/modules/surveys/lib/findSurveyProblems';
import type { StoredSurveyPage } from '@/modules/surveys/lib/surveyPages';
import type { Enums, Tables } from '@/types/database.types';

// Whether the pages on screen are saved: 'saving' while a save waits or runs, 'failed' when the last one did not go
// through (the next change tries again).
type SurveySaveState = 'saved' | 'saving' | 'failed';

// What the bar says of each.
const SAVE_STATES: Record<SurveySaveState, string> = {
	saved: 'Concept · opgeslagen',
	saving: 'Concept · opslaan…',
	failed: 'Concept · niet opgeslagen',
};

// What stops the draft from being sent, for the bar: how many rules no longer hold when only rules do ("1 regel klopt
// niet meer"), otherwise the first other problem ("Pagina 3 heeft nog geen vraag"). None without problems.
const describeSurveyProblems = (problems: SurveyProblem[]): string | undefined => {
	const otherProblem = problems.find((problem) => !isSurveyRuleProblem(problem));
	const rulePages = new Set(problems.filter(isSurveyRuleProblem).map((problem) => problem.pageKey));

	if (otherProblem) {
		return otherProblem.text;
	}

	if (rulePages.size === 0) {
		return undefined;
	}

	return rulePages.size === 1 ? '1 regel klopt niet meer' : `${rulePages.size} regels kloppen niet meer`;
};

// Whether what is on screen is saved, for the bar: a failed save until a change saves again, else saving until the
// pages on screen are the saved ones.
const getSaveState = (isSaved: boolean, hasSaveFailed: boolean): SurveySaveState => {
	if (isSaved) {
		return 'saved';
	}

	return hasSaveFailed ? 'failed' : 'saving';
};

type SurveyEditorBarProps = {
	// The survey's title.
	title: string;
	// Whether the pages are saved.
	saveState: SurveySaveState;
	// What stops the draft from being sent ("1 regel klopt niet meer"), in red before the steps; "Versturen" waits until
	// it is gone. Defaults to none.
	problem?: string;
	// Edit access to "Inhoud": whether it is saved, the ⋯ menu and "Versturen" show.
	canEdit: boolean;
	// Whether there is a change to take back.
	canUndo: boolean;
	// Whether there is a change to do again.
	canRedo: boolean;
	onUndo: () => void;
	onRedo: () => void;
	// Called by "Doorlopen".
	onWalkThrough: () => void;
	// Called by "Versturen".
	onSend: () => void;
};

// The bar on top: back to the surveys, the title and whether it is saved, or what stops the draft from being sent, and
// the steps. Below the desktop width a ⋯ menu holds undo and redo, which the canvas has in its own bar.
const SurveyEditorBar = ({
	title,
	saveState,
	problem,
	canEdit,
	canUndo,
	canRedo,
	onUndo,
	onRedo,
	onWalkThrough,
	onSend,
}: SurveyEditorBarProps) => {
	const actions: ButtonProps[] = [{
		variant: 'outline',
		icon: 'play',
		value: 'Doorlopen',
		onClick: onWalkThrough,
	}];

	if (canEdit) {
		actions.push({
			value: 'Versturen',
			disabled: problem !== undefined,
			onClick: onSend,
		});
	}

	return (
		<div
			className="survey-editor-bar"
			data-colorset="white"
		>
			<EditorBar
				backUrl={SURVEYS_URL}
				backLabel="Terug naar de enquêtes"
				title={title}
				status={canEdit ? SAVE_STATES[saveState] : 'Concept'}
				tag={canEdit && problem
					? {
						value: problem,
						tone: 'red',
						icon: 'warning',
					}
					: undefined}
				menuItems={canEdit
					? [
						{
							label: 'Ongedaan maken',
							icon: 'undo',
							disabled: !canUndo,
							onClick: onUndo,
						},
						{
							label: 'Opnieuw',
							icon: 'redo',
							disabled: !canRedo,
							onClick: onRedo,
						},
					]
					: undefined}
				actions={actions}
			/>
		</div>
	);
};

type SurveyEditorBeginProps = {
	// The ways the survey can be filled in.
	fillModes: Enums<'survey_fill_mode'>[];
	// Whether a click opens the settings.
	canEdit: boolean;
	onOpenSettings: () => void;
};

// "Begin" above the list below the desktop width: how the survey is filled in; with edit access it opens the settings.
const SurveyEditorBegin = ({
	fillModes,
	canEdit,
	onOpenSettings,
}: SurveyEditorBeginProps) => (
	<Interactive
		className="survey-editor-begin"
		disabled={!canEdit}
		onClick={onOpenSettings}
	>
		<IconMark
			icon="users"
			size="s"
			shape="square"
		/>
		<span className="survey-editor-begin-text">
			<Title
				value="Begin"
				size="card"
				element="span"
			/>
			<span className="body is-small survey-editor-begin-modes">{describeFillModes(fillModes)}</span>
		</span>
	</Interactive>
);

type SurveyEditorSendDialogProps = {
	// The draft.
	survey: Tables<'surveys'>;
	// Its pages as they are on screen.
	pages: StoredSurveyPage[];
	// Who can get the push, as loaded when "Versturen" was pressed.
	items: SendSurveyAudience[];
	// Whether the pages are being saved, which "Versturen" waits for.
	isSaving: boolean;
	// Called when it closes without sending.
	onClose: () => void;
	// Saves what is on screen, and says whether it is saved.
	onFlush: () => Promise<boolean>;
};

// "Enquête versturen" for a draft: who gets the push, and the link. send_survey() checks the saved pages, so what is on
// screen is saved first; once sent, the survey opens at its results.
const SurveyEditorSendDialog = ({
	survey,
	pages,
	items,
	isSaving,
	onClose,
	onFlush,
}: SurveyEditorSendDialogProps) => {
	const router = useRouter();
	const send = useSendSurvey();

	const handleSend = async (audience: Enums<'survey_audience'>) => {
		if (!(await onFlush())) {
			notify({
				title: 'Je laatste wijziging is niet opgeslagen. Probeer het opnieuw.',
				type: 'error',
			});
			return;
		}

		send.mutate({
			surveyId: survey.id,
			audience,
		}, { onSuccess: () => router.push(buildSurveyPageUrl(survey.id)) });
	};

	return (
		<SendSurveyDialog
			title={survey.title}
			pages={pages}
			items={items}
			url={buildSiteUrl(buildSurveyFillUrl(survey.id))}
			fillModes={survey.fill_modes}
			closesOn={survey.closes_on}
			isPending={send.isPending || isSaving}
			onClose={onClose}
			onSend={handleSend}
		/>
	);
};

type SurveyEditorProps = {
	// The draft, kept up to date by its query: its title, ways to fill in and closing day change in its settings.
	survey: Tables<'surveys'>;
	// Its pages as they were when the editor opened; from there the editor holds them, with their undo history.
	openedPages: StoredSurveyPage[];
};

// The editor of one draft: its pages with their undo history and autosave, the canvas or the list, the settings,
// "Doorlopen" (the pages on screen filled in as a member gets them, without keeping the answers) and "Versturen", after
// which the survey opens at its results.
const SurveyEditor = ({
	survey,
	openedPages,
}: SurveyEditorProps) => {
	const { modules } = useDashboard();
	const canEdit = hasEditAccess(modules, 'content');
	const history = useEditHistory<StoredSurveyPage[]>(openedPages);
	const pages = history.value;
	const autosave = useSurveyPagesAutosave(survey.id, openedPages, pages);
	const saveState = getSaveState(autosave.isSaved, autosave.hasSaveFailed);
	const isBelowDesktop = useMediaQuery(BELOW_DESKTOP_QUERY);
	const [isWalkingThrough, setIsWalkingThrough] = useState(false);
	// Who can get the push, loaded by "Versturen": while it is set, "Enquête versturen" is open.
	const [audiences, setAudiences] = useState<SendSurveyAudience[]>();
	const [settingsDraft, setSettingsDraft] = useState<SurveySettingsDraft>();
	const saveSettings = useSaveSurveySettings();
	const problems = findSurveyProblems(pages);
	const problem = describeSurveyProblems(problems);

	const handleOpenSettings = () => setSettingsDraft({
		title: survey.title,
		fillModes: survey.fill_modes,
		closesOn: survey.closes_on,
	});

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

	// Sending needs pages that send_survey() takes (findSurveyProblems), so "Versturen" in the bar waits for that. Who
	// can get the push is loaded by the click, so the dialog does not change while it is open.
	const handleOpenSend = async () => {
		if (problem) {
			notify({
				title: `${problem}.`,
				type: 'error',
			});
			return;
		}

		try {
			setAudiences(await loadSurveyAudiences(survey.event_id));
		} catch {
			notify({
				title: 'De groepen voor de push zijn niet geladen. Probeer het opnieuw.',
				type: 'error',
			});
		}
	};

	return (
		<div
			className="survey-editor"
			data-colorset="light"
		>
			<SurveyEditorBar
				title={survey.title}
				saveState={saveState}
				problem={problem}
				canEdit={canEdit}
				canUndo={history.canUndo}
				canRedo={history.canRedo}
				onUndo={history.undo}
				onRedo={history.redo}
				onWalkThrough={() => setIsWalkingThrough(true)}
				onSend={handleOpenSend}
			/>

			{!isBelowDesktop && (
				<SurveyCanvas
					items={pages}
					fillModes={survey.fill_modes}
					closesOn={survey.closes_on}
					canEdit={canEdit}
					canUndo={history.canUndo}
					canRedo={history.canRedo}
					onItemsChange={history.change}
					problems={problems}
					earlierItems={history.pastValues}
					onUndo={history.undo}
					onRedo={history.redo}
					onOpenSettings={handleOpenSettings}
				/>
			)}

			{isBelowDesktop && (
				<div className="survey-editor-list">
					<SurveyEditorBegin
						fillModes={survey.fill_modes}
						canEdit={canEdit}
						onOpenSettings={handleOpenSettings}
					/>
					<SurveyPageList
						items={pages}
						onItemsChange={canEdit ? history.change : undefined}
						problems={problems}
						earlierItems={history.pastValues}
					/>
				</div>
			)}

			<SurveySettingsDialog
				draft={settingsDraft}
				onDraftChange={setSettingsDraft}
				onSave={handleSaveSettings}
				onClose={() => setSettingsDraft(undefined)}
			/>

			{audiences && (
				<SurveyEditorSendDialog
					survey={survey}
					pages={pages}
					items={audiences}
					isSaving={saveState === 'saving'}
					onClose={() => setAudiences(undefined)}
					onFlush={autosave.flushPages}
				/>
			)}

			{isWalkingThrough && (
				<SurveyWalkthrough
					survey={survey}
					pages={pages}
					onClose={() => setIsWalkingThrough(false)}
				/>
			)}
		</div>
	);
};

// A draft opens in the editor; a sent survey no longer changes, so it leads to its results; a survey that does not exist
// says so; a load that fails shows the error with "Opnieuw proberen". While it loads, the plane stands empty. The editor
// draws its own bar, so it stands outside DashboardPage.
const SurveyEditorPage = () => {
	const searchParams = useSearchParams();
	const surveyId = Number(searchParams.get('id'));
	const loaded = useQuery(surveyEditorQuery(surveyId));
	const survey = loaded.data?.survey;

	// The editor waits for the survey as it is loaded again on opening (surveyEditorQuery), not a copy from the cache.
	if (loaded.data && survey?.status === 'draft' && loaded.isFetchedAfterMount) {
		return (
			<SurveyEditor
				key={survey.id}
				survey={survey}
				openedPages={loaded.data.pages}
			/>
		);
	}

	return (
		<div
			className="survey-editor is-empty"
			data-colorset="light"
		>
			{loaded.isError && (
				<InlineError
					text="De enquête is niet geladen."
					onRetry={() => loaded.refetch()}
				/>
			)}
			{loaded.isSuccess && !survey && (
				<EmptyState
					amelia="peeking"
					text="Deze enquête bestaat niet (meer)."
					action={{
						value: 'Naar de enquêtes',
						url: SURVEYS_URL,
					}}
				/>
			)}
			{survey && survey.status !== 'draft' && (
				<EmptyState
					amelia="peeking"
					text="Deze enquête is verstuurd, dus hij verandert niet meer."
					action={{
						value: 'Naar de resultaten',
						url: buildSurveyPageUrl(survey.id),
					}}
				/>
			)}
		</div>
	);
};

export default SurveyEditorPage;
