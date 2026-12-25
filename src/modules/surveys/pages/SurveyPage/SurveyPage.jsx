'use client';

import { useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { formatCount } from '@/lib/formatCount';
import { formatDate } from '@/lib/formatDates';
import { buildSurveyEditorUrl, buildSurveyPageUrl, SURVEY_RESULTS_PARTS } from '@/lib/urls/buildSurveyUrls';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import Modal from '@/materials/components/Modal/Modal';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import { surveyQuery, useCloseSurvey } from '@/modules/surveys/data/surveys';
import { readSurveyFilters } from '@/modules/surveys/lib/readSurveyFilters';
import { SURVEY_AUDIENCE_LABELS } from '@/modules/surveys/lib/surveyAudiences';
import { getSurveyStatusTag, isSurveyOpen } from '@/modules/surveys/lib/surveyStatus';

import SurveyExportDialog from './SurveyExportDialog/SurveyExportDialog';
import SurveyResults from './SurveyResults/SurveyResults';

// The header: "Enquête" until the survey has loaded, or when it does not exist. A draft with its title and "Concept";
// a sent survey with its status, its closing day while it is open, who got it and how many ("Wie op de con was ·
// 1.240"), for edit access "Exporteren" and, while it is open, "Sluiten", and its three tabs, which keep the filters on
// its results.
// onOpenDialog: The dialogs the buttons in the header open.
const getSurveyHeader = (surveyId, survey, part, filters, canEdit, onOpenDialog) => {
	if (!survey) {
		return { title: 'Enquête' };
	}

	if (survey.status === 'draft') {
		return {
			title: survey.title,
			tag: { value: 'Concept' },
		};
	}

	const isOpen = isSurveyOpen(survey);
	const closingFact = {
		text: `Sluit ${formatDate(survey.closes_on, 'day')}`,
		icon: 'clock',
	};
	const audienceFact = survey.audience && survey.audience_count !== null
		? {
			text: `${SURVEY_AUDIENCE_LABELS[survey.audience]} · ${formatCount(survey.audience_count)}`,
			icon: 'users',
		}
		: undefined;
	const closeAction = {
		value: 'Sluiten',
		variant: 'outline',
		onClick: () => onOpenDialog('close'),
	};
	const exportAction = {
		value: 'Exporteren',
		variant: 'outline',
		icon: 'download',
		onClick: () => onOpenDialog('export'),
	};
	// "Exporteren" comes last, so below the desktop width it is the wide button in the tab bar and "Sluiten" is in the ⋯
	// menu beside it.
	const editActions = isOpen ? [closeAction, exportAction] : [exportAction];

	return {
		currentPath: buildSurveyPageUrl(surveyId, part, filters),
		title: survey.title,
		tag: getSurveyStatusTag(survey),
		facts: [
			...(isOpen ? [closingFact] : []),
			...(audienceFact ? [audienceFact] : []),
		],
		actions: canEdit ? editActions : [],
		tabs: [
			{
				label: 'Resultaten',
				url: buildSurveyPageUrl(surveyId, 'resultaten', filters),
			},
			{
				label: 'Vragen',
				url: buildSurveyPageUrl(surveyId, 'vragen', filters),
			},
			{
				label: 'Wie',
				url: buildSurveyPageUrl(surveyId, 'wie', filters),
			},
		],
	};
};

// A sent survey: its results in three tabs, "Exporteren" as a pdf or a csv, and "Sluiten", which stops the answers
// while they keep standing.
const SentSurveyScreen = ({
	// The sent survey.
	survey,
	// Its pages, in order.
	pages,
	// The tab that is open, a tab of SURVEY_RESULTS_PARTS.
	part,
	// Edit access to "Inhoud": the "Wie" tab shows who answered with a name, and "Exporteren" and "Sluiten" are there.
	canEdit,
	// The filters on the results, from the address.
	filters,
	// Called with the filters after one was added or taken away.
	onFiltersChange,
	// The dialog that is open.
	// One of 'export', 'close'.
	dialog,
	// Opens or closes a dialog.
	onDialogChange,
}) => {
	const close = useCloseSurvey();

	return (
		<>
			<SurveyResults
				survey={survey}
				pages={pages}
				part={part}
				canEdit={canEdit}
				filters={filters}
				onFiltersChange={onFiltersChange}
			/>

			<Modal
				open={dialog === 'close'}
				onClose={() => onDialogChange(undefined)}
				title="Enquête sluiten?"
				text={`Er komen geen antwoorden meer bij. De ${formatCount(survey.response_count)} antwoorden blijven staan, en wie de link nog opent ziet dat hij gesloten is.`}
				confirmLabel="Sluiten"
				isConfirmPending={close.isPending}
				onConfirm={() => close.mutateAsync(survey.id, { onSuccess: () => onDialogChange(undefined) })}
			/>

			{canEdit && (
				<SurveyExportDialog
					survey={survey}
					pages={pages}
					filters={filters}
					open={dialog === 'export'}
					onClose={() => onDialogChange(undefined)}
				/>
			)}
		</>
	);
};

/**
 * SurveyPage is one sent survey under "Inhoud › Enquêtes", at /dashboard/inhoud/enquetes/enquete/?id=…: its results,
 * what was asked and who answered. A draft is changed in its editor, to which this page leads.
 *
 * Which survey comes from ?id=, which tab from ?deel= and the filters on its results from &filter=, read in the
 * browser, because the static export has no page per survey. A filter changes the address in place, so going back
 * from the answers to one question, or loading the page again, keeps them.
 */
const SurveyPage = () => {
	const searchParams = useSearchParams();
	const router = useRouter();
	const { access } = useDashboard();
	const surveyId = Number(searchParams.get('id'));
	const part = SURVEY_RESULTS_PARTS.find((name) => name === searchParams.get('deel')) ?? 'resultaten';
	const filters = readSurveyFilters(searchParams);
	const canEdit = access.content === 'edit';
	const loaded = useQuery(surveyQuery(surveyId));
	const survey = loaded.data?.survey;
	const [dialog, setDialog] = useState();

	const handleFiltersChange = (changed) => router.replace(buildSurveyPageUrl(surveyId, part, changed), { scroll: false });

	return (
		<DashboardPage
			{...getSurveyHeader(surveyId, survey, part, filters, canEdit, setDialog)}
			query={loaded}
			failedText="De enquête is niet geladen."
			missing={{ text: 'Deze enquête bestaat niet (meer).' }}
		>
			{({ survey: loadedSurvey, pages }) => {
				if (loadedSurvey.status === 'draft') {
					return (
						<EmptyState
							icon="edit"
							text="Deze enquête is nog een concept. Je past hem aan in de editor."
							action={{
								value: 'Naar de editor',
								url: buildSurveyEditorUrl(loadedSurvey.id),
							}}
						/>
					);
				}

				return (
					<SentSurveyScreen
						survey={loadedSurvey}
						pages={pages}
						part={part}
						canEdit={canEdit}
						filters={filters}
						onFiltersChange={handleFiltersChange}
						dialog={dialog}
						onDialogChange={setDialog}
					/>
				);
			}}
		</DashboardPage>
	);
};

export default SurveyPage;
