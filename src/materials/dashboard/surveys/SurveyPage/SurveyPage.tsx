'use client';

// SurveyPage is one survey under "Inhoud › Enquêtes", at /dashboard/inhoud/enquetes/enquete/?id=…: a draft opens in its
// editor, a sent survey at its results.

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { countStaff, surveyQuery, surveyResultsQuery, useCloseSurvey, useSendSurvey } from '@/data/surveys/surveys';
import type { SurveyNumbers } from '@/data/surveys/surveys';
import { useDashboard } from '@/hooks/useDashboard';
import { buildSiteUrl } from '@/lib/buildSiteUrl';
import { hasEditAccess } from '@/lib/dashboardModules';
import { formatDate } from '@/lib/formatDates';
import { notify } from '@/lib/notify';
import { buildSurveyFillUrl, buildSurveyPageUrl } from '@/lib/surveys/buildSurveyUrls';
import type { SurveyResultsPart } from '@/lib/surveys/buildSurveyUrls';
import type { StoredSurveyPage, SurveyQuestion } from '@/lib/surveys/surveyPages';
import { getSurveyStatusTag, isSurveyOpen } from '@/lib/surveys/surveyStatus';
import Modal from '@/materials/components/Modal/Modal';
import PreviewScreen from '@/materials/dashboard/content/PreviewScreen/PreviewScreen';
import type { HeaderAction } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import SendSurveyDialog from '@/materials/dashboard/surveys/SendSurveyDialog/SendSurveyDialog';
import SurveyEditor from '@/materials/dashboard/surveys/SurveyEditor/SurveyEditor';
import SurveyExportDialog from '@/materials/dashboard/surveys/SurveyExportDialog/SurveyExportDialog';
import SurveyResults from '@/materials/dashboard/surveys/SurveyResults/SurveyResults';
import type { Tables } from '@/types/database.types';

// The tabs of a sent survey, as ?deel= names them.
const RESULTS_PARTS: SurveyResultsPart[] = ['resultaten', 'vragen', 'wie'];

// A count with a dot per thousand: "1.204".
const NUMBER_FORMAT = new Intl.NumberFormat('nl-NL');

// The dialogs the buttons in the header open.
type SurveyDialog = 'preview' | 'send' | 'export' | 'close';

// What the header's buttons do.
type SurveyHeaderHandlers = {
	onOpenDialog: (dialog: SurveyDialog) => void;
	onOpenSend: () => void;
};

// The header: "Enquête" until the survey has loaded, or when it does not exist. A draft with "Voorbeeld" and
// "Versturen"; a sent survey with its status, its closing day while it is open, "Exporteren" once its numbers have
// loaded, "Sluiten" while it is open, and its three tabs.
const getSurveyHeader = (
	surveyId: number,
	survey: Tables<'surveys'> | undefined,
	part: SurveyResultsPart,
	hasNumbers: boolean,
	{ onOpenDialog, onOpenSend }: SurveyHeaderHandlers,
): DashboardPageHeader => {
	if (!survey) {
		return { title: 'Enquête' };
	}

	if (survey.status === 'draft') {
		return {
			title: survey.title,
			crumb: 'Nieuw',
			tag: { value: 'Concept' },
			actions: [
				{
					value: 'Voorbeeld',
					variant: 'outline',
					icon: 'eye',
					onClick: () => onOpenDialog('preview'),
				},
				{
					value: 'Versturen',
					icon: 'send',
					iconPosition: 'end',
					onClick: onOpenSend,
				},
			],
		};
	}

	const isOpen = isSurveyOpen(survey);
	const closeAction: HeaderAction = {
		value: 'Sluiten',
		variant: 'outline',
		onClick: () => onOpenDialog('close'),
	};

	return {
		currentPath: buildSurveyPageUrl(surveyId, part),
		title: survey.title,
		tag: getSurveyStatusTag(survey),
		facts: isOpen
			? [
				{
					text: `Sluit ${formatDate(survey.closes_on, 'day')}`,
					icon: 'clock',
				},
			]
			: [],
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

type SurveyDraftScreenProps = {
	// The draft.
	survey: Tables<'surveys'>;
	// Its pages, in order.
	pages: StoredSurveyPage[];
	// Edit access to "Inhoud": the editor's menus and buttons, and "Versturen" in "Voorbeeld".
	canEdit: boolean;
	// The dialog that is open. Defaults to none.
	dialog?: SurveyDialog;
	// The size of the staff, once it has loaded, for "De staff" in the dialog that sends.
	staffCount?: number;
	// Opens or closes a dialog.
	onDialogChange: (dialog?: SurveyDialog) => void;
	// Opens the dialog that sends the draft.
	onOpenSend: () => void;
};

// A draft: its editor, "Voorbeeld" showing the fill-in page as a member gets it, and the dialog that sends it.
const SurveyDraftScreen = ({
	survey,
	pages,
	canEdit,
	dialog,
	staffCount,
	onDialogChange,
	onOpenSend,
}: SurveyDraftScreenProps) => {
	const send = useSendSurvey();

	return (
		<>
			<SurveyEditor
				survey={survey}
				pages={pages}
				canEdit={canEdit}
			/>

			<SendSurveyDialog
				title={survey.title}
				questionCount={pages.flatMap((page) => page.questions).length}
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
				open={dialog === 'send'}
				isPending={send.isPending}
				onClose={() => onDialogChange(undefined)}
				onSend={(audience) => send.mutate({
					surveyId: survey.id,
					audience,
				}, { onSuccess: () => onDialogChange(undefined) })}
			/>

			{dialog === 'preview' && (
				<PreviewScreen
					src={buildSurveyFillUrl(survey.id)}
					title={survey.title}
					action={canEdit
						? {
							value: 'Versturen',
							variant: 'secondary',
							onClick: onOpenSend,
						}
						: undefined}
					onClose={() => onDialogChange(undefined)}
				/>
			)}
		</>
	);
};

type SentSurveyScreenProps = {
	// The sent survey.
	survey: Tables<'surveys'>;
	// Its questions, in order.
	questions: SurveyQuestion[];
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
	questions,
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
				questions={questions}
				part={part}
				canEdit={canEdit}
			/>

			<Modal
				open={dialog === 'close'}
				onClose={() => onDialogChange(undefined)}
				title="Enquête sluiten?"
				text={`Er komen geen antwoorden meer bij. De ${NUMBER_FORMAT.format(survey.response_count)} antwoorden blijven staan.`}
				confirmLabel="Sluiten"
				isConfirmPending={close.isPending}
				onConfirm={() => close.mutate(survey.id, { onSuccess: () => onDialogChange(undefined) })}
			/>

			{numbers && (
				<SurveyExportDialog
					survey={survey}
					questions={questions}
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
	const [staffCount, setStaffCount] = useState<number>();

	// Sending needs a question. The dialog opens at once; the size of the staff shows once it has loaded.
	const handleOpenSend = async () => {
		if (!loaded.data?.pages.some((page) => page.questions.length > 0)) {
			notify({
				title: 'Voeg eerst een vraag toe.',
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
		<DashboardPage
			{...getSurveyHeader(surveyId, survey, part, results.data !== undefined, {
				onOpenDialog: setDialog,
				onOpenSend: handleOpenSend,
			})}
			query={loaded}
			failedText="De enquête is niet geladen."
			missing={{ text: 'Deze enquête bestaat niet (meer).' }}
		>
			{({ survey: loadedSurvey, pages }) => {
				if (loadedSurvey.status === 'draft') {
					return (
						<SurveyDraftScreen
							survey={loadedSurvey}
							pages={pages}
							canEdit={canEdit}
							dialog={dialog}
							staffCount={staffCount}
							onDialogChange={setDialog}
							onOpenSend={handleOpenSend}
						/>
					);
				}

				return (
					<SentSurveyScreen
						survey={loadedSurvey}
						questions={pages.flatMap((page) => page.questions)}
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
