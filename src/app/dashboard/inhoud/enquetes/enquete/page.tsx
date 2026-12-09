'use client';

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { buildSiteUrl } from '@/lib/buildSiteUrl';
import { hasEditAccess } from '@/lib/dashboardModules';
import { formatDate } from '@/lib/formatDates';
import { getSurveyStatusTag, isSurveyOpen } from '@/lib/surveyStatus';
import type { MetaItem } from '@/materials/basics/Meta/Meta';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import Modal from '@/materials/components/Modal/Modal';
import { notify } from '@/materials/components/Notification/Notification';
import type { HeaderAction, HeaderTab } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import SendSurveyDialog from '@/materials/dashboard/SendSurveyDialog/SendSurveyDialog';
import type { Tables } from '@/types/database.types';

import { countStaff, surveyQuery, surveyResultsQuery, useCloseSurvey, useSendSurvey } from '../../_data/surveys';
import PreviewScreen from '../../_parts/PreviewScreen';
import SurveyEditor from '../../_parts/SurveyEditor';
import type { SurveyNumbers } from '../../_parts/SurveyExportDialog';
import SurveyExportDialog from '../../_parts/SurveyExportDialog';
import type { ResultsPart } from '../../_parts/SurveyResults';
import SurveyResults from '../../_parts/SurveyResults';

import '../../content.scss';
import './survey.scss';

// One survey under "Inhoud › Enquêtes", at /dashboard/inhoud/enquetes/enquete/?id=…: a draft opens in its editor, a
// sent survey at its results.

// The tabs of a sent survey, as ?deel= names them.
const RESULTS_PARTS: ResultsPart[] = ['resultaten', 'vragen', 'wie'];

// A count with a dot per thousand: "1.204".
const NUMBER_FORMAT = new Intl.NumberFormat('nl-NL');

// The dialogs the buttons in the header open.
type SurveyDialog = 'preview' | 'send' | 'export' | 'close';

// The header of a survey, as DashboardPage takes it.
type SurveyHeaderProps = {
	// Only for a sent survey, so the header marks the tab in ?deel=.
	currentPath?: string;
	title: string;
	crumb?: string;
	tag?: TagProps;
	facts?: MetaItem[];
	actions?: HeaderAction[];
	tabs?: HeaderTab[];
};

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
	part: ResultsPart,
	hasNumbers: boolean,
	{ onOpenDialog, onOpenSend }: SurveyHeaderHandlers,
): SurveyHeaderProps => {
	const pageUrl = `/dashboard/inhoud/enquetes/enquete/?id=${surveyId}`;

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
					iconPosition: 'end',
					onClick: () => onOpenDialog('preview'),
				},
				{
					value: 'Versturen',
					icon: 'send',
					onClick: onOpenSend,
				},
			],
		};
	}

	const isOpen = isSurveyOpen(survey);
	const closeAction: HeaderAction = {
		value: 'Sluiten',
		variant: 'outline',
		// On a phone the round button holds only "Exporteren".
		phonePlace: 'hidden',
		onClick: () => onOpenDialog('close'),
	};

	return {
		currentPath: part === 'resultaten' ? pageUrl : `${pageUrl}&deel=${part}`,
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
		actions: [
			{
				value: 'Exporteren',
				variant: 'outline',
				icon: 'download',
				iconPosition: 'end',
				disabled: !hasNumbers,
				onClick: () => onOpenDialog('export'),
			},
			...(isOpen ? [closeAction] : []),
		],
		tabs: [
			{
				label: 'Resultaten',
				url: pageUrl,
			},
			{
				label: 'Vragen',
				url: `${pageUrl}&deel=vragen`,
			},
			{
				label: 'Wie',
				url: `${pageUrl}&deel=wie`,
			},
		],
	};
};

type SurveyDraftScreenProps = {
	survey: Tables<'surveys'>;
	questions: Tables<'survey_questions'>[];
	canEdit: boolean;
	dialog?: SurveyDialog;
	// The size of the staff, once it has loaded, for "De staff" in the dialog that sends.
	staffCount?: number;
	onDialogChange: (dialog?: SurveyDialog) => void;
	onOpenSend: () => void;
};

// A draft: its editor, "Voorbeeld" showing the fill-in page as a member gets it, and the dialog that sends it.
const SurveyDraftScreen = ({
	survey,
	questions,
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
				questions={questions}
				canEdit={canEdit}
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
				url={buildSiteUrl(`/e/?id=${survey.id}`)}
				fillModes={survey.fill_modes}
				closingDay={formatDate(survey.closes_on, 'day')}
				open={dialog === 'send'}
				isPending={send.isPending}
				onOpenChange={(open) => onDialogChange(open ? 'send' : undefined)}
				onSend={(audience) => send.mutate({
					surveyId: survey.id,
					audience,
				}, { onSuccess: () => onDialogChange(undefined) })}
			/>

			{dialog === 'preview' && (
				<PreviewScreen
					src={`/e/?id=${survey.id}`}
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
	survey: Tables<'surveys'>;
	questions: Tables<'survey_questions'>[];
	part: ResultsPart;
	canEdit: boolean;
	dialog?: SurveyDialog;
	// The survey's numbers, once they have loaded, for the export.
	numbers?: SurveyNumbers;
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
				onOpenChange={(open) => onDialogChange(open ? 'close' : undefined)}
				title="Enquête sluiten?"
				text={`Er komen geen antwoorden meer bij. De ${NUMBER_FORMAT.format(survey.response_count)} antwoorden blijven staan.`}
				confirmLabel="Sluiten"
				isConfirmDisabled={close.isPending}
				onConfirm={() => close.mutate(survey.id, { onSuccess: () => onDialogChange(undefined) })}
			/>

			{numbers && (
				<SurveyExportDialog
					survey={survey}
					questions={questions}
					numbers={numbers}
					open={dialog === 'export'}
					onOpenChange={(open) => onDialogChange(open ? 'export' : undefined)}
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
		if (!loaded.data?.questions.length) {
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
		<div className="survey">
			<DashboardPage
				{...getSurveyHeader(surveyId, survey, part, results.data !== undefined, {
					onOpenDialog: setDialog,
					onOpenSend: handleOpenSend,
				})}
				query={loaded}
				failedText="De enquête is niet geladen."
				missing={{ text: 'Deze enquête bestaat niet (meer).' }}
			>
				{({ survey: loadedSurvey, questions }) => {
					if (loadedSurvey.status === 'draft') {
						return (
							<SurveyDraftScreen
								survey={loadedSurvey}
								questions={questions}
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
							questions={questions}
							part={part}
							canEdit={canEdit}
							dialog={dialog}
							numbers={results.data?.numbers}
							onDialogChange={setDialog}
						/>
					);
				}}
			</DashboardPage>
		</div>
	);
};

export default SurveyPage;
