'use client';

// SurveyPage is one sent survey under "Inhoud › Enquêtes", at /dashboard/inhoud/enquetes/enquete/?id=…: its results,
// what was asked and who answered. A draft is changed in its editor, to which this page leads.

import { useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { hasEditAccess } from '@/lib/dashboardModules';
import { formatCount } from '@/lib/formatCount';
import { formatDate } from '@/lib/formatDates';
import { buildSurveyEditorUrl, buildSurveyPageUrl } from '@/lib/urls/buildSurveyUrls';
import type { SurveyResultsPart } from '@/lib/urls/buildSurveyUrls';
import type { MetaItem } from '@/materials/basics/Meta/Meta';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import Modal from '@/materials/components/Modal/Modal';
import type { HeaderAction } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import SurveyExportDialog from '@/modules/surveys/components/SurveyExportDialog/SurveyExportDialog';
import SurveyResults from '@/modules/surveys/components/SurveyResults/SurveyResults';
import { surveyQuery, useCloseSurvey } from '@/modules/surveys/data/surveys';
import { readSurveyFilters } from '@/modules/surveys/lib/readSurveyFilters';
import { SURVEY_AUDIENCE_LABELS } from '@/modules/surveys/lib/surveyAudiences';
import type { StoredSurveyPage, SurveyCondition } from '@/modules/surveys/lib/surveyPages';
import { getSurveyStatusTag, isSurveyOpen } from '@/modules/surveys/lib/surveyStatus';
import type { Tables } from '@/types/database.types';

// The tabs of a sent survey, as ?deel= names them.
const RESULTS_PARTS: SurveyResultsPart[] = ['resultaten', 'vragen', 'wie'];

// The dialogs the buttons in the header open.
type SurveyDialog = 'export' | 'close';

// The header: "Enquête" until the survey has loaded, or when it does not exist. A draft with its title and "Concept";
// a sent survey with its status, its closing day while it is open, who got it and how many ("Wie op de con was ·
// 1.240"), for edit access "Exporteren" and, while it is open, "Sluiten", and its three tabs, which keep the filters on
// its results.
const getSurveyHeader = (
	surveyId: number,
	survey: Tables<'surveys'> | undefined,
	part: SurveyResultsPart,
	filters: SurveyCondition[],
	canEdit: boolean,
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
			text: `${SURVEY_AUDIENCE_LABELS[survey.audience]} · ${formatCount(survey.audience_count)}`,
			icon: 'users',
		}
		: undefined;
	const closeAction: HeaderAction = {
		value: 'Sluiten',
		variant: 'outline',
		onClick: () => onOpenDialog('close'),
	};
	const exportAction: HeaderAction = {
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

type SentSurveyScreenProps = {
	// The sent survey.
	survey: Tables<'surveys'>;
	// Its pages, in order.
	pages: StoredSurveyPage[];
	// The tab that is open.
	part: SurveyResultsPart;
	// Edit access to "Inhoud": the "Wie" tab shows who answered with a name, and "Exporteren" and "Sluiten" are there.
	canEdit: boolean;
	// The filters on the results, from the address.
	filters: SurveyCondition[];
	// Called with the filters after one was added or taken away.
	onFiltersChange: (filters: SurveyCondition[]) => void;
	// The dialog that is open. Defaults to none.
	dialog?: SurveyDialog;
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
	filters,
	onFiltersChange,
	dialog,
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
				onConfirm={() => close.mutate(survey.id, { onSuccess: () => onDialogChange(undefined) })}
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

// Which survey comes from ?id=, which tab from ?deel= and the filters on its results from &filter=, read in the
// browser, because the static export has no page per survey. A filter changes the address in place, so going back
// from the answers to one question, or loading the page again, keeps them.
const SurveyPage = () => {
	const searchParams = useSearchParams();
	const router = useRouter();
	const { modules } = useDashboard();
	const surveyId = Number(searchParams.get('id'));
	const part = RESULTS_PARTS.find((name) => name === searchParams.get('deel')) ?? 'resultaten';
	const filters = readSurveyFilters(searchParams);
	const canEdit = hasEditAccess(modules, 'content');
	const loaded = useQuery(surveyQuery(surveyId));
	const survey = loaded.data?.survey;
	const [dialog, setDialog] = useState<SurveyDialog>();

	const handleFiltersChange = (changed: SurveyCondition[]) => router.replace(buildSurveyPageUrl(surveyId, part, changed), { scroll: false });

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
