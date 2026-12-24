'use client';

import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { MILLISECONDS_PER_DAY } from '@/lib/durations';
import { formatDate, formatDateTitle, parseDutchDateTime } from '@/lib/formatDates';
import { buildSurveyEditorUrl, buildSurveyPageUrl } from '@/lib/urls/buildSurveyUrls';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import DataTable from '@/materials/dashboard/DataTable/DataTable';
import type { DataTableItem } from '@/materials/dashboard/DataTable/DataTable';
import NewSurveyDialog from '@/modules/surveys/components/NewSurveyDialog/NewSurveyDialog';
import type { LoadedSurvey } from '@/modules/surveys/data/surveys';
import { surveysQuery, useCreateSurvey } from '@/modules/surveys/data/surveys';
import { formatAnswerCount } from '@/modules/surveys/lib/formatAnswerCount';
import { getSurveyStatusTag } from '@/modules/surveys/lib/surveyStatus';
import type { Tables } from '@/types/database.types';

// The closing day as the list writes it: the weekday when it is within the coming week ("Zondag"), else the date
// ("30 nov").
const formatClosingDay = (closesOn: string): string => {
	// Noon in the Netherlands, so the closing day counts as "within the coming week" until halfway through it.
	const day = parseDutchDateTime(`${closesOn}T12:00`);
	const daysAway = (day.getTime() - Date.now()) / MILLISECONDS_PER_DAY;

	if (daysAway >= 0 && daysAway < 6) {
		return formatDateTitle(day, 'weekday');
	}

	return formatDate(day, 'shortDay');
};

// One survey as a row of the list: its title (leading to its editor while it is a draft, else to its results), its
// status, how many answered and when it closes; on a phone the last two under the title.
const toSurveyRow = (survey: Tables<'surveys'>): DataTableItem => {
	const status = getSurveyStatusTag(survey);
	const closingDay = formatClosingDay(survey.closes_on);

	return {
		id: survey.id,
		cells: [
			{
				kind: 'title',
				value: survey.title,
				url: survey.status === 'draft' ? buildSurveyEditorUrl(survey.id) : buildSurveyPageUrl(survey.id),
				summary: `${formatAnswerCount(survey.response_count)} · ${closingDay}`,
			},
			{
				kind: 'tag',
				value: status.value,
				tone: status.tone,
			},
			{
				kind: 'text',
				value: String(survey.response_count),
			},
			{
				kind: 'text',
				value: closingDay,
			},
		],
	};
};

/**
 * SurveysPage is "Inhoud › Enquêtes", at /dashboard/inhoud/enquetes/: every survey with its status, how many answered
 * and when it closes. A row opens the survey (a draft in its editor, a sent one at its results); "Nieuwe enquête" asks
 * for a copy of an earlier survey or a blank one, makes it and opens it in its editor.
 *
 * The surveys after a con are listed here too; they start from the con's "Na afloop" tab.
 */
const SurveysPage = () => {
	const router = useRouter();
	const surveys = useQuery(surveysQuery());
	const create = useCreateSurvey();
	const [isCreating, setIsCreating] = useState(false);

	const handleCreate = (source?: LoadedSurvey) => create.mutate({ source }, { onSuccess: (surveyId) => router.push(buildSurveyEditorUrl(surveyId)) });

	return (
		<DashboardPage
			actions={[
				{
					value: 'Nieuwe enquête',
					icon: 'plus',
					onClick: () => setIsCreating(true),
				},
			]}
			query={surveys}
			failedText="De enquêtes zijn niet geladen."
		>
			{(items) => (
				<>
					{items.length === 0 && (
						<EmptyState
							amelia="peeking"
							text="Nog geen enquêtes."
						/>
					)}

					{items.length > 0 && (
						<DataTable
							columns={[
								{
									heading: 'Enquête',
								},
								{
									heading: 'Status',
								},
								{
									heading: 'Antwoorden',
									isDetail: true,
								},
								{
									heading: 'Sluit',
									isDetail: true,
								},
							]}
							items={items.map(({ survey }) => toSurveyRow(survey))}
						/>
					)}

					{isCreating && (
						<NewSurveyDialog
							items={items}
							isPending={create.isPending}
							onClose={() => setIsCreating(false)}
							onConfirm={handleCreate}
						/>
					)}
				</>
			)}
		</DashboardPage>
	);
};

export default SurveysPage;
