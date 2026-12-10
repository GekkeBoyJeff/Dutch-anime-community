'use client';

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import type { QuestionAnswers } from '@/data/surveys/surveys';
import { questionAnswersQuery } from '@/data/surveys/surveys';
import { buildSurveyPageUrl } from '@/lib/surveys/buildSurveyUrls';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import OpenAnswerList from '@/materials/dashboard/surveys/OpenAnswerList/OpenAnswerList';
import SurveyExportDialog from '@/materials/dashboard/surveys/SurveyExportDialog/SurveyExportDialog';

import '@/materials/dashboard/content/content.scss';
import './SurveyAnswersPage.scss';

// Every answer to one open question of a survey, at /dashboard/inhoud/enquetes/enquete/antwoorden/?id=…&vraag=…, where
// "Alle 88" under its first answers leads: eight at a time, with a search and the filter "Met een idee".

// A count with a dot per thousand: "1.204".
const NUMBER_FORMAT = new Intl.NumberFormat('nl-NL');

// How many answered the question, from the survey's numbers.
const countAnswered = (loaded: QuestionAnswers, questionId: number): number => loaded.numbers.questions.find((each) => each.id === questionId)?.answered ?? 0;

// The header: "Antwoorden" until the question has loaded, then the question under its survey with how many answered;
// "Exporteren" once it has loaded.
const getOpenAnswersHeader = (
	surveyId: number,
	questionId: number,
	loaded: QuestionAnswers | null | undefined,
	onExport: () => void,
): DashboardPageHeader => ({
	title: loaded?.questions.find((each) => each.id === questionId)?.title ?? 'Antwoorden',
	parent: loaded
		? {
			value: loaded.survey.title,
			url: buildSurveyPageUrl(surveyId),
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
const SurveyAnswersPage = () => {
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
				missing={{ text: 'Deze enquête bestaat niet (meer).' }}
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
							onClose={() => setIsExporting(false)}
						/>
					</>
				)}
			</DashboardPage>
		</div>
	);
};

export default SurveyAnswersPage;
