import { useQuery } from '@tanstack/react-query';

import { surveyResultsQuery } from '@/data/surveys/surveys';
import { buildSurveyAnswersUrl } from '@/lib/surveys/buildSurveyUrls';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import { calculatePercent } from '@/materials/dashboard/AnswerBars/AnswerBars';
import DataTable from '@/materials/dashboard/DataTable/DataTable';
import type { DataTableItem } from '@/materials/dashboard/DataTable/DataTable';
import NumberTile from '@/materials/dashboard/NumberTile/NumberTile';
import QueryContent from '@/materials/dashboard/QueryContent/QueryContent';
import Quote from '@/materials/dashboard/Quote/Quote';
import QuestionBars from '@/materials/dashboard/surveys/QuestionBars/QuestionBars';
import QuestionList from '@/materials/dashboard/surveys/QuestionList/QuestionList';
import type { SurveyNumbers } from '@/materials/dashboard/surveys/SurveyExportDialog/SurveyExportDialog';
import type { Tables } from '@/types/database.types';

// A sent survey, in three tabs: "Resultaten" with the numbers and per question its bars or first open answers, "Vragen"
// with what was asked, and "Wie" with who answered with a name. Its page holds the header with "Exporteren" and
// "Sluiten".

// The three parts of a sent survey, as ?deel= in the address ("resultaten" has none).
export type ResultsPart = 'resultaten' | 'vragen' | 'wie';

type SurveyResultsProps = {
	// The sent survey.
	survey: Tables<'surveys'>;
	// Its questions, in order.
	questions: Tables<'survey_questions'>[];
	// The tab that is open.
	part: ResultsPart;
	// Edit access to "Inhoud": also the "Wie" tab (who answered with a name). With read access the numbers and the
	// answers without names show.
	canEdit: boolean;
};

// A count with a dot per thousand: "1.204".
const NUMBER_FORMAT = new Intl.NumberFormat('nl-NL');

// How many "Meest gekozen" NumberTiles there are: one for each of the first two choice questions.
const MOST_CHOSEN_TILES = 2;

// The most picked choice of a choice question with its share, for a "Meest gekozen" NumberTile; undefined before
// anyone answered it.
const findMostChosen = (question: Tables<'survey_questions'>, counts: SurveyNumbers['questions'][number]) => {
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
const findQuestionCounts = (numbers: SurveyNumbers, question: Tables<'survey_questions'>) => numbers.questions.find((each) => each.id === question.id);

type ResultCardProps = {
	// The survey, for the link to all open answers.
	surveyId: number;
	// The question the card is about.
	question: Tables<'survey_questions'>;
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
					url: buildSurveyAnswersUrl(surveyId, question.id),
				}
				: undefined}
		>
			{isOpenQuestion && firstAnswers.length > 0 && (
				<div className="content-quotes">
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

// "Resultaten" starts with the numbers: how many answered, and the most picked choice of the first two choice
// questions. "Wie" names who answered with a Discord name or logged in, and counts the anonymous answers.
const SurveyResults = ({
	survey,
	questions,
	part,
	canEdit,
}: SurveyResultsProps) => {
	const results = useQuery(surveyResultsQuery(survey.id));

	// The first two choice questions with their numbers, for the "Meest gekozen" NumberTiles.
	const choiceQuestions = questions.filter((question) => question.kind !== 'open');
	const openQuestions = questions.filter((question) => question.kind === 'open');
	const tileQuestions = choiceQuestions.filter((question) => question.kind !== 'rating').slice(0, MOST_CHOSEN_TILES);

	return (
		<>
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

			{part !== 'vragen' && (
				<QueryContent
					query={results}
					failedText="De resultaten zijn niet geladen."
				>
					{({ numbers, firstAnswers }) => (
						<>
							{part === 'resultaten' && (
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
													firstAnswers={firstAnswers.get(question.id)}
												/>
											))}
										</Column>
									)}
								</Columns>
							)}

							{part === 'wie' && canEdit && (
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
						</>
					)}
				</QueryContent>
			)}
		</>
	);
};

export default SurveyResults;
