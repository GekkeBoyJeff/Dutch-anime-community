import { useQuery } from '@tanstack/react-query';

import { surveyResultsQuery } from '@/data/surveys/surveys';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Stack from '@/materials/basics/Stack/Stack';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import { calculatePercent } from '@/materials/dashboard/AnswerBars/AnswerBars';
import DataTable from '@/materials/dashboard/DataTable/DataTable';
import type { DataTableItem } from '@/materials/dashboard/DataTable/DataTable';
import NumberTile from '@/materials/dashboard/NumberTile/NumberTile';
import QueryContent from '@/materials/dashboard/QueryContent/QueryContent';
import QuestionList from '@/materials/dashboard/surveys/QuestionList/QuestionList';
import SurveyResultCard from '@/materials/dashboard/surveys/SurveyResultCard/SurveyResultCard';
import type { SurveyQuestionResult } from '@/materials/dashboard/surveys/SurveyResultCard/SurveyResultCard';
import type { Tables } from '@/types/database.types';

// A sent survey, in three tabs: "Resultaten" with the numbers and per question its bars or first open answers, "Vragen"
// with what was asked, and "Wie" with who answered with a name. Its page holds the header with "Exporteren" and
// "Sluiten".

// The three parts of a sent survey, as ?deel= in the address ("resultaten" has none).
export type ResultsPart = 'resultaten' | 'vragen' | 'wie';

type SurveyResultsProps = {
	// The sent survey.
	survey: Tables<'surveys'>;
	// Its questions, in order, for "Vragen".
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
const findMostChosen = ({ question, answered, counts }: SurveyQuestionResult) => {
	let bestPlace = -1;
	let bestCount = 0;

	counts.forEach((count, place) => {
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
		share: calculatePercent(bestCount, answered),
	};
};

// "Resultaten" starts with the numbers: how many answered, and the most picked choice of the first two choice
// questions. "Wie" names who answered with a Discord name or logged in, and counts the anonymous answers.
const SurveyResults = ({
	survey,
	questions,
	part,
	canEdit,
}: SurveyResultsProps) => {
	const surveyResults = useQuery(surveyResultsQuery(survey.id));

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
					query={surveyResults}
					failedText="De resultaten zijn niet geladen."
				>
					{({ numbers, results }) => {
						const choiceResults = results.filter((result) => result.question.kind !== 'open');
						const openResults = results.filter((result) => result.question.kind === 'open');
						// The first two choice questions, for the "Meest gekozen" NumberTiles.
						const tileResults = choiceResults.filter((result) => result.question.kind !== 'rating').slice(0, MOST_CHOSEN_TILES);

						return (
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
										{tileResults.map((result, index) => {
											const mostChosen = findMostChosen(result);

											return (
												<Column
													key={result.question.id}
													span={{
														default: 6,
														desktop: 4,
													}}
													className={index > 0 ? 'survey-results-extra-tile' : undefined}
												>
													<NumberTile
														label="Meest gekozen"
														value={mostChosen?.choice ?? '–'}
														context={mostChosen ? `${mostChosen.share} · ${result.question.title}` : result.question.title}
													/>
												</Column>
											);
										})}

										{choiceResults.length > 0 && (
											<Column
												span={{
													default: 12,
													desktop: openResults.length > 0 ? 7 : 12,
												}}
											>
												<Stack>
													{choiceResults.map((result) => (
														<SurveyResultCard
															key={result.question.id}
															result={result}
														/>
													))}
												</Stack>
											</Column>
										)}
										{openResults.length > 0 && (
											<Column
												span={{
													default: 12,
													desktop: choiceResults.length > 0 ? 5 : 12,
												}}
											>
												<Stack>
													{openResults.map((result) => (
														<SurveyResultCard
															key={result.question.id}
															result={result}
														/>
													))}
												</Stack>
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
						);
					}}
				</QueryContent>
			)}
		</>
	);
};

export default SurveyResults;
