'use client';

// 'use client' makes this component also run in the browser: it loads the survey's numbers there, with the member's
// session.

import { useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import type { LoadedConvention } from '@/lib/loadConvention';
import { getSupabase } from '@/lib/supabase';
import { isSurveyOpen } from '@/lib/surveyStatus';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Link from '@/materials/basics/Link/Link';
import AnswerBars, { calculatePercent } from '@/materials/dashboard/AnswerBars/AnswerBars';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import EmptyState from '@/materials/dashboard/EmptyState/EmptyState';
import InlineError from '@/materials/dashboard/InlineError/InlineError';
import NumberTile from '@/materials/dashboard/NumberTile/NumberTile';
import Quote from '@/materials/dashboard/Quote/Quote';
import type { Database } from '@/types/database.types';

// The survey after a con, on the con's own "Enquête" page: first the numbers (how many answered of who was scanned, and
// the share of the first answer of the first choice questions, such as "Vond je de stand leuk?"), then the bars and the
// first open answers. The same survey is under "Inhoud" too, with "Wie" and "Exporteren" for the editors.

type Survey = Database['public']['Tables']['surveys']['Row'];
type SurveyQuestion = Database['public']['Tables']['survey_questions']['Row'];

type ConSurveyProps = {
	// The con the survey is about.
	convention: LoadedConvention;
	// The address of the con's page, the step back in the breadcrumb.
	conUrl: string;
};

// The numbers survey_results() gives: how many answered, and per question how many answered it and picked each option.
type Results = {
	responses: number;
	questions: {
		id: number;
		answered: number;
		counts: number[];
	}[];
};

// Everything the page shows.
type ConSurveyData = {
	survey: Survey;
	// Whether it takes answers now, as it was when the page loaded.
	isOpen: boolean;
	questions: SurveyQuestion[];
	results: Results;
	// The first open answers per open question.
	firstAnswers: Map<number, string[]>;
	// How many different members were scanned at the con: who the survey was for.
	scannedPeople: number;
};

type PageState =
	| { status: 'loading' }
	| { status: 'missing' }
	| { status: 'failed' }
	| { status: 'ready'; loaded: ConSurveyData };

// How many open answers a card shows before "Alle 34".
const OPEN_ANSWERS_SHOWN = 3;

// How many single-choice questions get a NumberTile, with the share of their first option.
const CHOICE_TILES = 2;

const NUMBER_FORMAT = new Intl.NumberFormat('nl-NL');

const CLOSING_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	weekday: 'long',
	day: 'numeric',
	month: 'long',
});

// Loads the con's survey, its questions, its numbers, the first open answers and how many people were scanned. The
// numbers and the answers come for anyone with access to "Inhoud" (survey_results and RLS); names never come here.
const loadConSurvey = async (eventId: number): Promise<ConSurveyData | undefined> => {
	const supabase = getSupabase();
	const [surveyResult, scansResult] = await Promise.all([
		supabase.from('surveys').select('*').eq('event_id', eventId).maybeSingle(),
		supabase.from('scans').select('member_id').eq('event_id', eventId),
	]);

	if (surveyResult.error) {
		throw surveyResult.error;
	}

	if (scansResult.error) {
		throw scansResult.error;
	}

	const survey = surveyResult.data;

	if (!survey || survey.status === 'draft') {
		return undefined;
	}

	const [questionsResult, resultsResult] = await Promise.all([
		supabase.from('survey_questions').select('*').eq('survey_id', survey.id).order('position').order('id'),
		supabase.rpc('survey_results', { target_survey: survey.id }),
	]);

	if (questionsResult.error) {
		throw questionsResult.error;
	}

	if (resultsResult.error) {
		throw resultsResult.error;
	}

	const firstAnswers = new Map<number, string[]>();

	for (const question of questionsResult.data.filter((each) => each.kind === 'open')) {
		const answers = await supabase
			.from('survey_answers')
			.select('text_answer')
			.eq('question_id', question.id)
			.limit(OPEN_ANSWERS_SHOWN);

		if (answers.error) {
			throw answers.error;
		}

		firstAnswers.set(question.id, answers.data.map((answer) => answer.text_answer ?? ''));
	}

	return {
		survey,
		isOpen: isSurveyOpen(survey),
		questions: questionsResult.data,
		results: resultsResult.data as Results,
		firstAnswers,
		scannedPeople: new Set(scansResult.data.map((scan) => scan.member_id)).size,
	};
};

const ConSurvey = ({
	convention,
	conUrl,
}: ConSurveyProps) => {
	const { modules, ownModule } = useDashboard();
	const [state, setState] = useState<PageState>({ status: 'loading' });
	const { event } = convention.loaded;

	useEffect(() => {
		loadConSurvey(event.id)
			.then((loaded) => setState(loaded
				? {
					status: 'ready',
					loaded,
				}
				: { status: 'missing' }))
			.catch(() => setState({ status: 'failed' }));
	}, [event.id]);

	if (state.status === 'loading') {
		return null;
	}

	if (state.status !== 'ready') {
		return (
			<>
				<DashboardHeader
					modules={modules}
					ownModule={ownModule}
					currentPath={`${conUrl}&deel=enquete`}
					title="Enquête"
					parent={{
						value: event.name,
						url: conUrl,
					}}
				/>
				{state.status === 'failed' && <InlineError text="De enquête is niet geladen. Laad de pagina opnieuw." />}
				{state.status === 'missing' && (
					<EmptyState
						amelia="peeking"
						text="Er is nog geen enquête verstuurd over deze con."
						action={{
							value: 'Naar Na afloop',
							url: `${conUrl}&deel=na-afloop`,
						}}
					/>
				)}
			</>
		);
	}

	const { survey, isOpen, questions, results, firstAnswers, scannedPeople } = state.loaded;
	const findQuestionCounts = (question: SurveyQuestion) => results.questions.find((each) => each.id === question.id);
	const tileQuestions = questions.filter((question) => question.kind === 'single').slice(0, CHOICE_TILES);
	const cardQuestions = questions.filter((question) => !tileQuestions.includes(question));

	return (
		<>
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={`${conUrl}&deel=enquete`}
				title={survey.title}
				parent={{
					value: event.name,
					url: conUrl,
				}}
				tag={isOpen
					? {
						value: 'Loopt',
						tone: 'good',
					}
					: {
						value: 'Gesloten',
						tone: 'expired',
					}}
				facts={[
					{
						// A date alone would be read as midnight UTC, which is the day before west of UTC; noon in the
						// browser's own time keeps the closing day right everywhere.
						text: `${isOpen ? 'Sluit' : 'Sloot'} ${CLOSING_FORMAT.format(new Date(`${survey.closes_on}T12:00:00`))} 23:59`,
						icon: 'clock',
					},
				]}
			/>

			<Columns className="con-survey">
				<Column
					span={{
						default: 12,
						tablet: 4,
					}}
				>
					<NumberTile
						label="Antwoorden"
						value={NUMBER_FORMAT.format(results.responses)}
						context={`van ${NUMBER_FORMAT.format(scannedPeople)} die gescand werden`}
					/>
				</Column>
				{tileQuestions.map((question) => {
					const counts = findQuestionCounts(question);
					const answered = counts?.answered ?? 0;
					const second = question.options[1];

					return (
						<Column
							key={question.id}
							span={{
								default: 12,
								tablet: 4,
							}}
						>
							<NumberTile
								label={question.title}
								value={calculatePercent(counts?.counts[0] ?? 0, answered)}
								context={second ? `${calculatePercent(counts?.counts[1] ?? 0, answered)} ${second.toLowerCase()}` : undefined}
							/>
						</Column>
					);
				})}

				{cardQuestions.map((question) => {
					const counts = findQuestionCounts(question);
					const answers = firstAnswers.get(question.id) ?? [];

					return (
						<Column
							key={question.id}
							span={{
								default: 12,
								desktop: question.kind === 'open' ? 5 : 7,
							}}
							className="event-page-card"
						>
							<div className="event-page-card-head">
								<h2 className="title is-h4">{question.title}</h2>
								{question.kind === 'open' && counts && counts.answered > 0 && (
									<Link
										value={`Alle ${NUMBER_FORMAT.format(counts.answered)}`}
										url={`/dashboard/inhoud/enquetes/enquete/antwoorden/?id=${survey.id}&vraag=${question.id}`}
										icon="arrow-right"
									/>
								)}
							</div>
							{question.kind === 'open' && answers.length === 0 && <p className="body is-small">Nog geen antwoorden.</p>}
							{question.kind === 'open' && answers.map((text, place) => (
								<Quote
									key={place}
									text={text}
								/>
							))}
							{question.kind !== 'open' && (
								<AnswerBars
									total={counts?.answered ?? 0}
									items={(question.kind === 'rating' ? ['1', '2', '3', '4', '5'] : question.options).map((label, place) => ({
										label,
										count: counts?.counts[place] ?? 0,
									}))}
								/>
							)}
						</Column>
					);
				})}
			</Columns>
		</>
	);
};

export default ConSurvey;
