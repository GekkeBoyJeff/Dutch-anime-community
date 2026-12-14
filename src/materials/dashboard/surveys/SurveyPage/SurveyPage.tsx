'use client';

// SurveyPage is one sent survey under "Inhoud › Enquêtes", at /dashboard/inhoud/enquetes/enquete/?id=…: its results,
// what was asked and who answered. A draft is changed in its editor, to which this page leads.

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { surveyQuery, surveyResultsQuery, useCloseSurvey } from '@/data/surveys/surveys';
import type { SurveyNumbers } from '@/data/surveys/surveys';
import { useDashboard } from '@/hooks/useDashboard';
import { hasEditAccess } from '@/lib/dashboardModules';
import { formatDate } from '@/lib/formatDates';
import { buildSurveyEditorUrl, buildSurveyPageUrl } from '@/lib/surveys/buildSurveyUrls';
import type { SurveyResultsPart } from '@/lib/surveys/buildSurveyUrls';
import { SURVEY_AUDIENCE_LABELS } from '@/lib/surveys/surveyAudiences';
import type { StoredSurveyPage } from '@/lib/surveys/surveyPages';
import { getSurveyStatusTag, isSurveyOpen } from '@/lib/surveys/surveyStatus';
import type { MetaItem } from '@/materials/basics/Meta/Meta';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import Modal from '@/materials/components/Modal/Modal';
import type { HeaderAction } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import SurveyExportDialog from '@/materials/dashboard/surveys/SurveyExportDialog/SurveyExportDialog';
import SurveyResults from '@/materials/dashboard/surveys/SurveyResults/SurveyResults';
import type { Tables } from '@/types/database.types';

// The tabs of a sent survey, as ?deel= names them.
const RESULTS_PARTS: SurveyResultsPart[] = ['resultaten', 'vragen', 'wie'];

// A count with a dot per thousand: "1.204".
const NUMBER_FORMAT = new Intl.NumberFormat('nl-NL');

// The dialogs the buttons in the header open.
type SurveyDialog = 'export' | 'close';

// The header: "Enquête" until the survey has loaded, or when it does not exist. A draft with its title and "Concept";
// a sent survey with its status, its closing day while it is open, who got it and how many ("Wie op de con was ·
// 1.240"), "Exporteren" once its numbers have loaded, "Sluiten" while it is open, and its three tabs.
const getSurveyHeader = (
	surveyId: number,
	survey: Tables<'surveys'> | undefined,
	part: SurveyResultsPart,
	hasNumbers: boolean,
	onOpenDialog: (dialog: SurveyDialog) => void,
): DashboardPageHeader => {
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
	const closingFact: MetaItem = {
		text: `Sluit ${formatDate(survey.closes_on, 'day')}`,
		icon: 'clock',
	};
	const audienceFact: MetaItem | undefined = survey.audience && survey.audience_count !== null
		? {
			text: `${SURVEY_AUDIENCE_LABELS[survey.audience]} · ${NUMBER_FORMAT.format(survey.audience_count)}`,
			icon: 'users',
		}
		: undefined;
	const closeAction: HeaderAction = {
		value: 'Sluiten',
		variant: 'outline',
		onClick: () => onOpenDialog('close'),
	};

	return {
		currentPath: buildSurveyPageUrl(surveyId, part),
		title: survey.title,
		tag: getSurveyStatusTag(survey),
		facts: [
			...(isOpen ? [closingFact] : []),
			...(audienceFact ? [audienceFact] : []),
		],
		// "Exporteren" comes last, so below the desktop width it is the wide button in the tab bar and "Sluiten" is in
		// the ⋯ menu beside it.
		actions: [
			...(isOpen ? [closeAction] : []),
			{
				value: 'Exporteren',
				variant: 'outline',
				icon: 'download',
				disabled: !hasNumbers,
				onClick: () => onOpenDialog('export'),
			},
		],
		tabs: [
			{
				label: 'Resultaten',
				url: buildSurveyPageUrl(surveyId),
			},
			{
				label: 'Vragen',
				url: buildSurveyPageUrl(surveyId, 'vragen'),
			},
			{
				label: 'Wie',
				url: buildSurveyPageUrl(surveyId, 'wie'),
			},
		],
	};
};

type SentSurveyScreenProps = {
	// The sent survey.
	survey: Tables<'surveys'>;
	// Its pages, in order.
	pages: StoredSurveyPage[];
	// The tab that is open.
	part: SurveyResultsPart;
	// Edit access to "Inhoud": the "Wie" tab shows who answered with a name.
	canEdit: boolean;
	// The dialog that is open. Defaults to none.
	dialog?: SurveyDialog;
	// The survey's numbers, once they have loaded, for the export.
	numbers?: SurveyNumbers;
	// Opens or closes a dialog.
	onDialogChange: (dialog?: SurveyDialog) => void;
};

// A sent survey: its results in three tabs, "Exporteren" as a pdf or a csv, and "Sluiten", which stops the answers
// while they keep standing.
const SentSurveyScreen = ({
	survey,
	pages,
	part,
	canEdit,
	dialog,
	numbers,
	onDialogChange,
}: SentSurveyScreenProps) => {
	const close = useCloseSurvey();

	return (
		<>
			<SurveyResults
				survey={survey}
				pages={pages}
				part={part}
				canEdit={canEdit}
			/>

			<Modal
				open={dialog === 'close'}
				onClose={() => onDialogChange(undefined)}
				title="Enquête sluiten?"
				text={`Er komen geen antwoorden meer bij. De ${NUMBER_FORMAT.format(survey.response_count)} antwoorden blijven staan, en wie de link nog opent ziet dat hij gesloten is.`}
				confirmLabel="Sluiten"
				isConfirmPending={close.isPending}
				onConfirm={() => close.mutate(survey.id, { onSuccess: () => onDialogChange(undefined) })}
			/>

			{numbers && (
				<SurveyExportDialog
					survey={survey}
					questions={pages.flatMap((page) => page.questions)}
					numbers={numbers}
					open={dialog === 'export'}
					onClose={() => onDialogChange(undefined)}
				/>
			)}
		</>
	);
};

// Which survey comes from ?id= and which tab from ?deel=, read in the browser, because the static export has no page
// per survey.
const SurveyPage = () => {
	const searchParams = useSearchParams();
	const { modules } = useDashboard();
	const surveyId = Number(searchParams.get('id'));
	const part = RESULTS_PARTS.find((name) => name === searchParams.get('deel')) ?? 'resultaten';
	const canEdit = hasEditAccess(modules, 'content');
	const loaded = useQuery(surveyQuery(surveyId));
	const survey = loaded.data?.survey;
	const results = useQuery({
		...surveyResultsQuery(surveyId),
		enabled: survey !== undefined && survey.status !== 'draft',
	});
	const [dialog, setDialog] = useState<SurveyDialog>();

	return (
		<DashboardPage
			{...getSurveyHeader(surveyId, survey, part, results.data !== undefined, setDialog)}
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
						dialog={dialog}
						numbers={results.data?.numbers}
						onDialogChange={setDialog}
					/>
				);
			}}
		</DashboardPage>
	);
};

export default SurveyPage;
