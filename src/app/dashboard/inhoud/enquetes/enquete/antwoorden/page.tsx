'use client';

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import type { Crumb } from '@/materials/basics/Breadcrumb/Breadcrumb';
import type { MetaItem } from '@/materials/basics/Meta/Meta';
import type { HeaderAction } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';

import type { QuestionAnswers } from '../../../_data/surveys';
import { questionAnswersQuery } from '../../../_data/surveys';
import OpenAnswerList from '../../../_parts/OpenAnswerList';
import SurveyExportDialog from '../../../_parts/SurveyExportDialog';

import '../../../content.scss';
import './open-answers.scss';

// Every answer to one open question of a survey, at /dashboard/inhoud/enquetes/enquete/antwoorden/?id=…&vraag=…, where
// "Alle 88" under its first answers leads: eight at a time, with a search and the filter "Met een idee".

// A count with a dot per thousand: "1.204".
const NUMBER_FORMAT = new Intl.NumberFormat('nl-NL');

// The header of the question's page, as DashboardPage takes it.
type OpenAnswersHeaderProps = {
	title: string;
	parent?: Crumb;
	facts: MetaItem[];
	actions: HeaderAction[];
};

// How many answered the question, from the survey's numbers.
const countAnswered = (loaded: QuestionAnswers, questionId: number): number => loaded.numbers.questions.find((each) => each.id === questionId)?.answered ?? 0;

// The header: "Antwoorden" until the question has loaded, then the question under its survey with how many answered;
// "Exporteren" once it has loaded.
const getOpenAnswersHeader = (
	surveyId: number,
	questionId: number,
	loaded: QuestionAnswers | undefined,
	onExport: () => void,
): OpenAnswersHeaderProps => ({
	title: loaded?.questions.find((each) => each.id === questionId)?.title ?? 'Antwoorden',
	parent: loaded
		? {
			value: loaded.survey.title,
			url: `/dashboard/inhoud/enquetes/enquete/?id=${surveyId}`,
		}
		: undefined,
	facts: loaded ? [{ text: `${NUMBER_FORMAT.format(countAnswered(loaded, questionId))} antwoorden · anoniem` }] : [],
	actions: [
		{
			value: 'Exporteren',
			variant: 'outline',
			icon: 'download',
			iconPosition: 'end',
			disabled: !loaded,
			onClick: onExport,
		},
	],
});

// The answers show without names, also those given with one ("· anoniem"); who answered is on the "Wie" tab.
const OpenAnswersPage = () => {
	const searchParams = useSearchParams();
	const surveyId = Number(searchParams.get('id'));
	const questionId = Number(searchParams.get('vraag'));
	const loaded = useQuery(questionAnswersQuery(surveyId, questionId));
	const [isExporting, setIsExporting] = useState(false);

	return (
		<div className="open-answers">
			<DashboardPage
				{...getOpenAnswersHeader(surveyId, questionId, loaded.data, () => setIsExporting(true))}
				query={loaded}
				failedText="De antwoorden zijn niet geladen."
			>
				{(answers) => (
					<>
						<OpenAnswerList
							surveyId={surveyId}
							questionId={questionId}
							answered={countAnswered(answers, questionId)}
							ideaCount={answers.ideaCount}
						/>

						<SurveyExportDialog
							survey={answers.survey}
							questions={answers.questions}
							numbers={answers.numbers}
							open={isExporting}
							onOpenChange={setIsExporting}
						/>
					</>
				)}
			</DashboardPage>
		</div>
	);
};

export default OpenAnswersPage;
