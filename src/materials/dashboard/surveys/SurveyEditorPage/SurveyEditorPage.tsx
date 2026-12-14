'use client';

// SurveyEditorPage is the editor of a survey draft over the whole screen, at /dashboard/inhoud/enquetes/bewerken/?id=…:
// a bar with the way back, the title, whether it is saved, what stops it from being sent, "Doorlopen" and "Versturen";
// from the desktop width the pages on a canvas, below it the pages as a list. Every change is saved a moment after it
// is made, and can be taken back.

import { useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import {
	countStaff,
	surveyEditorQuery,
	useSaveSurveySettings,
	useSendSurvey,
	useSurveyPagesAutosave,
} from '@/data/surveys/surveys';
import { BELOW_DESKTOP_QUERY } from '@/design-system/breakpoints.mjs';
import { useDashboard } from '@/hooks/useDashboard';
import { useEditHistory } from '@/hooks/useEditHistory';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { buildSiteUrl } from '@/lib/buildSiteUrl';
import { hasEditAccess } from '@/lib/dashboardModules';
import { formatDate } from '@/lib/formatDates';
import { notify } from '@/lib/notify';
import { buildSurveyFillUrl, buildSurveyPageUrl, SURVEYS_URL } from '@/lib/surveys/buildSurveyUrls';
import { describeFillModes } from '@/lib/surveys/fillModes';
import { findSurveyProblems, isSurveyRuleProblem } from '@/lib/surveys/findSurveyProblems';
import type { SurveyProblem } from '@/lib/surveys/findSurveyProblems';
import type { StoredSurveyPage } from '@/lib/surveys/surveyPages';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import Menu from '@/materials/components/Menu/Menu';
import PreviewScreen from '@/materials/dashboard/content/PreviewScreen/PreviewScreen';
import SendSurveyDialog from '@/materials/dashboard/surveys/SendSurveyDialog/SendSurveyDialog';
import SurveyCanvas from '@/materials/dashboard/surveys/SurveyCanvas/SurveyCanvas';
import SurveyPageList from '@/materials/dashboard/surveys/SurveyPageList/SurveyPageList';
import SurveySettingsDialog from '@/materials/dashboard/surveys/SurveySettingsDialog/SurveySettingsDialog';
import type { SurveySettingsDraft } from '@/materials/dashboard/surveys/SurveySettingsDialog/SurveySettingsDialog';
import type { Enums, Tables } from '@/types/database.types';

// Whether the pages on screen are saved: 'saving' while a save waits or runs, 'failed' when the last one did not go
// through (the next change tries again).
type SurveySaveState = 'saved' | 'saving' | 'failed';

// The words and icon of each, beside the title.
const SAVE_STATES: Record<SurveySaveState, { value: string; icon?: IconName }> = {
	saved: {
		value: 'Opgeslagen',
		icon: 'check',
	},
	saving: { value: 'Opslaan…' },
	failed: {
		value: 'Niet opgeslagen',
		icon: 'warning',
	},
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

// The screens over the editor: "Doorlopen" and "Versturen". "Begin" opens the settings, which keep their own draft.
type SurveyEditorDialog = 'preview' | 'send';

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

// The bar on top: back to the surveys, the title as the page's heading with "Concept" and whether it is saved, what
// stops the draft from being sent, and the steps. Below the desktop width the steps stand at the bottom of the screen,
// and a ⋯ menu holds undo and redo, which the canvas has in its own bar.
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
	const saved = SAVE_STATES[saveState];

	return (
		<header
			className="survey-editor-bar"
			data-colorset="white"
		>
			<Button
				variant="outline"
				icon="arrow-left"
				value="Enquêtes"
				url={SURVEYS_URL}
			/>
			<div className="survey-editor-bar-title">
				<Title
					value={title}
					size={4}
					element="h1"
				/>
				<Tag
					value="Concept"
					isPill
				/>
				{canEdit && (
					<span className="body is-small survey-editor-bar-saved">
						{saved.icon && (
							<Icon name={saved.icon} />
						)}
						{saved.value}
					</span>
				)}
			</div>
			{canEdit && problem && (
				<Tag
					value={problem}
					tone="red"
					icon="warning"
					isPill
				/>
			)}
			{canEdit && (
				<span className="survey-editor-bar-more">
					<Menu
						items={[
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
						]}
					/>
				</span>
			)}
			<div className="survey-editor-bar-steps">
				<Button
					variant="outline"
					icon="play"
					value="Doorlopen"
					onClick={onWalkThrough}
				/>
				{canEdit && (
					<Button
						className="survey-editor-bar-send"
						value="Versturen"
						disabled={problem !== undefined}
						onClick={onSend}
					/>
				)}
			</div>
		</header>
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
		<span className="survey-editor-begin-icon">
			<Icon name="users" />
		</span>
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
	// How many questions it has.
	questionCount: number;
	// The size of the staff, once it has loaded.
	staffCount?: number;
	// Whether the pages are being saved, which "Versturen" waits for.
	isSaving: boolean;
	// Whether the dialog is open.
	open: boolean;
	// Called when it closes without sending.
	onClose: () => void;
	// Saves what is on screen, and says whether it is saved.
	onFlush: () => Promise<boolean>;
};

// "Enquête versturen" for a draft: who gets the push, and the link. send_survey() checks the saved pages, so what is on
// screen is saved first; once sent, the survey opens at its results.
const SurveyEditorSendDialog = ({
	survey,
	questionCount,
	staffCount,
	isSaving,
	open,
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
			questionCount={questionCount}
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
			url={buildSiteUrl(buildSurveyFillUrl(survey.id))}
			fillModes={survey.fill_modes}
			closingDay={formatDate(survey.closes_on, 'day')}
			open={open}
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
// "Doorlopen" (the fill-in page as a member gets it) and "Versturen", after which the survey opens at its results.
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
	const [dialog, setDialog] = useState<SurveyEditorDialog>();
	const [settingsDraft, setSettingsDraft] = useState<SurveySettingsDraft>();
	const [staffCount, setStaffCount] = useState<number>();
	const saveSettings = useSaveSurveySettings();
	const questionCount = pages.flatMap((page) => page.questions).length;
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

	// "Doorlopen" shows the saved pages, so a change that still waits is saved first. When that fails, the bar says "Niet
	// opgeslagen" and the fill-in page shows what was saved before. Without edit access nothing is saved.
	const handleWalkThrough = async () => {
		if (canEdit) {
			await autosave.flushPages();
		}

		setDialog('preview');
	};

	// Sending needs pages that send_survey() takes (findSurveyProblems); "Versturen" in the bar waits for that, the one
	// over "Doorlopen" says what is wrong. The dialog opens at once; the size of the staff shows once it has loaded.
	const handleOpenSend = async () => {
		if (problem) {
			notify({
				title: `${problem}.`,
				type: 'error',
			});
			return;
		}

		setDialog('send');

		try {
			setStaffCount(await countStaff());
		} catch {
			// Without the number the choice says "Stand-staff en hoger", and sending works the same.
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
				onWalkThrough={handleWalkThrough}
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

			<SurveyEditorSendDialog
				survey={survey}
				questionCount={questionCount}
				staffCount={staffCount}
				isSaving={saveState === 'saving'}
				open={dialog === 'send'}
				onClose={() => setDialog(undefined)}
				onFlush={autosave.flushPages}
			/>

			{dialog === 'preview' && (
				<PreviewScreen
					src={buildSurveyFillUrl(survey.id)}
					title={survey.title}
					action={canEdit
						? {
							value: 'Versturen',
							variant: 'secondary',
							onClick: handleOpenSend,
						}
						: undefined}
					onClose={() => setDialog(undefined)}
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
