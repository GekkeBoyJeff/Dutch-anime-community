'use client';

// 'use client' makes this component also run in the browser: it loads the numbers there, with the member's session.

import { useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { getSupabase } from '@/lib/supabase';
import { isSurveyOpen, getSurveyStatusTag } from '@/lib/surveyStatus';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import Modal from '@/materials/components/Modal/Modal';
import { notify } from '@/materials/components/Notification/Notification';
import { calculatePercent } from '@/materials/dashboard/AnswerBars/AnswerBars';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import DataTable from '@/materials/dashboard/DataTable/DataTable';
import type { DataTableItem } from '@/materials/dashboard/DataTable/DataTable';
import NumberTile from '@/materials/dashboard/NumberTile/NumberTile';
import Quote from '@/materials/dashboard/Quote/Quote';
import type { Database } from '@/types/database.types';

import type { SurveyNumbers } from './ExportDialog';
import ExportDialog from './ExportDialog';
import QuestionBars from './QuestionBars';
import QuestionList from './QuestionList';

// A sent survey, in three tabs: "Resultaten" with the numbers and per question its bars or first open answers, "Vragen"
// with what was asked, and "Wie" with who answered with a name. "Exporteren" makes a pdf or a csv; "Sluiten" stops
// the answers while they keep standing.

type Survey = Database['public']['Tables']['surveys']['Row'];
type SurveyQuestion = Database['public']['Tables']['survey_questions']['Row'];

// The three parts of a sent survey, as ?deel= in the address ("resultaten" has none).
export type ResultsPart = 'resultaten' | 'vragen' | 'wie';

type SurveyResultsProps = {
	// The sent survey.
	survey: Survey;
	// Its questions, in order.
	questions: SurveyQuestion[];
	// The tab that is open.
	part: ResultsPart;
	// Edit access to "Inhoud": also the "Wie" tab (who answered with a name). With read access the numbers and the
	// answers without names show, and the header hides "Exporteren" and "Sluiten".
	canEdit: boolean;
	// Called after "Sluiten", so the page loads the survey again.
	onChange: () => void;
};

// The closing day, "30 november". It is read at noon (T12:00:00), so it stays the same day in any time zone.
const CLOSING_DAY_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'long',
});

// A count with a dot per thousand: "1.204".
const NUMBER_FORMAT = new Intl.NumberFormat('nl-NL');

// How many open answers a card shows before "Alle 88".
const OPEN_ANSWERS_SHOWN = 3;

// How many "Meest gekozen" NumberTiles there are: one for each of the first two choice questions.
const MOST_CHOSEN_TILES = 2;

// The most picked choice of a choice question with its share, for a "Meest gekozen" NumberTile; undefined before
// anyone answered it.
const findMostChosen = (question: SurveyQuestion, counts: SurveyNumbers['questions'][number]) => {
	let bestPlace = -1;
	let bestCount = 0;

	counts.counts.forEach((count, place) => {
		if (count > bestCount) {
			bestPlace = place;
			bestCount = count;
		}
	});

	if (bestPlace === -1) {
		return undefined;
	}

	return {
		choice: question.items[bestPlace],
		share: calculatePercent(bestCount, counts.answered),
	};
};

// The numbers of one question in the results; undefined if the question is newer than the numbers.
const findQuestionCounts = (numbers: SurveyNumbers, question: SurveyQuestion) => numbers.questions.find((each) => each.id === question.id);

type ResultCardProps = {
	// The survey, for the link to all open answers.
	surveyId: number;
	// The question the card is about.
	question: SurveyQuestion;
	// Its numbers from survey_results(). Defaults to none: the question is newer than the numbers.
	counts?: SurveyNumbers['questions'][number];
	// The first open answers, for an open question. Defaults to none.
	firstAnswers?: string[];
};

// One question in the results: the bars of a choice or a score, or the first open answers with "Alle 88" to the rest.
const ResultCard = ({
	surveyId,
	question,
	counts,
	firstAnswers = [],
}: ResultCardProps) => {
	const isOpenQuestion = question.kind === 'open';
	const answered = counts?.answered ?? 0;

	return (
		<Card
			variant="outline"
			title={question.title}
			link={isOpenQuestion && answered > 0
				? {
					value: `Alle ${NUMBER_FORMAT.format(answered)}`,
					url: `/dashboard/inhoud/enquetes/enquete/antwoorden/?id=${surveyId}&vraag=${question.id}`,
				}
				: undefined}
		>
			{isOpenQuestion && firstAnswers.length > 0 && (
				<div className="survey-results-quotes">
					{firstAnswers.map((text, place) => (
						<Quote
							key={place}
							text={text}
						/>
					))}
				</div>
			)}
			{isOpenQuestion && firstAnswers.length === 0 && <p className="body is-small">Nog geen antwoorden.</p>}
			{!isOpenQuestion && counts && (
				<QuestionBars
					question={question}
					counts={counts.counts}
					answered={counts.answered}
				/>
			)}
		</Card>
	);
};

// Loads the numbers of a survey and the first answers to each open question. Anyone with access to "Inhoud" reads
// them; the names of who answered with one come only with edit access (survey_results leaves them out otherwise).
const loadNumbers = async (surveyId: number, questions: SurveyQuestion[]) => {
	const supabase = getSupabase();
	const { data, error } = await supabase.rpc('survey_results', { target_survey: surveyId });

	if (error) {
		throw error;
	}

	const firstAnswers = new Map<number, string[]>();

	for (const question of questions.filter((each) => each.kind === 'open')) {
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
		numbers: data as SurveyNumbers,
		firstAnswers,
	};
};

// "Resultaten" starts with the numbers: how many answered, and the most picked choice of the first two choice
// questions. "Wie" names who answered with a Discord name or logged in, and counts the anonymous answers.
const SurveyResults = ({
	survey,
	questions,
	part,
	canEdit,
	onChange,
}: SurveyResultsProps) => {
	const { modules, ownModule } = useDashboard();
	const [numbers, setNumbers] = useState<SurveyNumbers>();
	const [openAnswers, setOpenAnswers] = useState<Map<number, string[]>>(new Map());
	const [hasFailed, setHasFailed] = useState(false);
	const [isClosing, setIsClosing] = useState(false);
	const [isExporting, setIsExporting] = useState(false);
	const pageUrl = `/dashboard/inhoud/enquetes/enquete/?id=${survey.id}`;
	const isOpen = isSurveyOpen(survey);
	const status = getSurveyStatusTag(survey);

	const showNumbers = useCallback(() => {
		loadNumbers(survey.id, questions)
			.then((loaded) => {
				setNumbers(loaded.numbers);
				setOpenAnswers(loaded.firstAnswers);
			})
			.catch(() => setHasFailed(true));
	}, [survey.id, questions]);

	useEffect(() => {
		showNumbers();
	}, [showNumbers]);

	const handleClose = async () => {
		const { error } = await getSupabase().rpc('close_survey', { target_survey: survey.id });

		if (error) {
			notify({
				title: 'Dat lukte niet. Probeer het opnieuw.',
				type: 'error',
			});
			return;
		}

		setIsClosing(false);
		notify({ title: 'De enquête is gesloten.' });
		onChange();
	};

	// The first two choice questions with their numbers, for the "Meest gekozen" NumberTiles.
	const choiceQuestions = questions.filter((question) => question.kind !== 'open');
	const openQuestions = questions.filter((question) => question.kind === 'open');
	const tileQuestions = choiceQuestions.filter((question) => question.kind !== 'rating').slice(0, MOST_CHOSEN_TILES);

	return (
		<>
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={part === 'resultaten' ? pageUrl : `${pageUrl}&deel=${part}`}
				title={survey.title}
				tag={status}
				facts={isOpen
					? [
						{
							text: `Sluit ${CLOSING_DAY_FORMAT.format(new Date(`${survey.closes_on}T12:00:00`))}`,
							icon: 'clock',
						},
					]
					: []}
				actions={[
					{
						value: 'Exporteren',
						variant: 'outline',
						icon: 'download',
						iconPosition: 'end',
						disabled: !numbers,
						onClick: () => setIsExporting(true),
					},
					...(isOpen
						? [
							{
								value: 'Sluiten',
								variant: 'outline' as const,
								// On a phone the round button holds only "Exporteren".
								phonePlace: 'hidden' as const,
								onClick: () => setIsClosing(true),
							},
						]
						: []),
				]}
				tabs={[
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
				]}
			/>

			{part === 'vragen' && (
				<Card variant="outline">
					<QuestionList items={questions} />
				</Card>
			)}

			{part === 'wie' && !canEdit && (
				<EmptyState
					icon="lock"
					text="Wie er met een naam invulde, is voor de redactie."
				/>
			)}

			{part !== 'vragen' && hasFailed && (
				<InlineError
					text="De resultaten zijn niet geladen."
					onRetry={() => {
						setHasFailed(false);
						showNumbers();
					}}
				/>
			)}

			{part === 'resultaten' && numbers && (
				<Columns className="survey-results">
					<Column
						span={{
							default: 6,
							desktop: 4,
						}}
					>
						<NumberTile
							label="Antwoorden"
							value={NUMBER_FORMAT.format(numbers.responses)}
							context={`van ${NUMBER_FORMAT.format(numbers.members)} leden`}
						/>
					</Column>
					{tileQuestions.map((question, index) => {
						const counts = findQuestionCounts(numbers, question);
						const mostChosen = counts && findMostChosen(question, counts);

						return (
							<Column
								key={question.id}
								span={{
									default: 6,
									desktop: 4,
								}}
								className={index > 0 ? 'survey-results-extra-tile' : undefined}
							>
								<NumberTile
									label="Meest gekozen"
									value={mostChosen?.choice ?? '–'}
									context={mostChosen ? `${mostChosen.share} · ${question.title}` : question.title}
								/>
							</Column>
						);
					})}

					{choiceQuestions.length > 0 && (
						<Column
							span={{
								default: 12,
								desktop: openQuestions.length > 0 ? 7 : 12,
							}}
							className="survey-results-stack"
						>
							{choiceQuestions.map((question) => (
								<ResultCard
									key={question.id}
									surveyId={survey.id}
									question={question}
									counts={findQuestionCounts(numbers, question)}
								/>
							))}
						</Column>
					)}
					{openQuestions.length > 0 && (
						<Column
							span={{
								default: 12,
								desktop: choiceQuestions.length > 0 ? 5 : 12,
							}}
							className="survey-results-stack"
						>
							{openQuestions.map((question) => (
								<ResultCard
									key={question.id}
									surveyId={survey.id}
									question={question}
									counts={findQuestionCounts(numbers, question)}
									firstAnswers={openAnswers.get(question.id)}
								/>
							))}
						</Column>
					)}
				</Columns>
			)}

			{part === 'wie' && canEdit && numbers && (
				<>
					<p className="body">
						{numbers.anonymous === 1 ? '1 persoon vulde hem anoniem in.' : `${NUMBER_FORMAT.format(numbers.anonymous)} mensen vulden hem anoniem in.`}
					</p>
					{numbers.people.length > 0 && (
						<DataTable
							columns={[
								{
									heading: 'Naam',
								},
								{
									heading: 'Ingevuld',
								},
							]}
							items={numbers.people.map((person): DataTableItem => ({
								id: person.response,
								cells: [
									{
										kind: 'text',
										value: person.name,
									},
									{
										kind: 'text',
										value: person.mode === 'account' ? 'Ingelogd' : 'Met Discord-naam',
									},
								],
							}))}
						/>
					)}
				</>
			)}

			<Modal
				open={isClosing}
				onOpenChange={setIsClosing}
				title="Enquête sluiten?"
				text={`Er komen geen antwoorden meer bij. De ${NUMBER_FORMAT.format(survey.response_count)} antwoorden blijven staan.`}
				confirmLabel="Sluiten"
				onConfirm={handleClose}
			/>

			{numbers && (
				<ExportDialog
					survey={survey}
					questions={questions}
					numbers={numbers}
					open={isExporting}
					onOpenChange={setIsExporting}
				/>
			)}
		</>
	);
};

export default SurveyResults;
