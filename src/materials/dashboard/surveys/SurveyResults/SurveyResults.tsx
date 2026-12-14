// SurveyResults is a sent survey, in three tabs: "Resultaten" with the numbers and per question its bars or first open
// answers, "Vragen" with its pages and what was asked on them, and "Wie" with who answered with a name. Its page holds the header with
// "Exporteren" and "Sluiten".

import { useQuery } from '@tanstack/react-query';

import { surveyResultsQuery } from '@/data/surveys/surveys';
import type { SurveyNumbers } from '@/data/surveys/surveys';
import { calculatePercent } from '@/lib/calculatePercent';
import type { SurveyResultsPart } from '@/lib/surveys/buildSurveyUrls';
import type { StoredSurveyPage } from '@/lib/surveys/surveyPages';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Stack from '@/materials/basics/Stack/Stack';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import DataTable from '@/materials/dashboard/DataTable/DataTable';
import type { DataTableItem } from '@/materials/dashboard/DataTable/DataTable';
import NumberTile from '@/materials/dashboard/NumberTile/NumberTile';
import QueryContent from '@/materials/dashboard/QueryContent/QueryContent';
import SurveyPageList from '@/materials/dashboard/surveys/SurveyPageList/SurveyPageList';
import SurveyResultCard from '@/materials/dashboard/surveys/SurveyResultCard/SurveyResultCard';
import type { SurveyQuestionResult } from '@/materials/dashboard/surveys/SurveyResultCard/SurveyResultCard';
import type { Tables } from '@/types/database.types';

export type SurveyResultsProps = {
	// The sent survey.
	survey: Tables<'surveys'>;
	// Its pages with their questions, in order, for "Vragen".
	pages: StoredSurveyPage[];
	// The tab that is open.
	part: SurveyResultsPart;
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

type SurveyResultsOverviewProps = {
	// How many answered, of how many members.
	numbers: SurveyNumbers;
	// Every question with its numbers, in the survey's order.
	results: SurveyQuestionResult[];
};

// "Resultaten": how many answered and the most picked choice of the first two choice questions, then the choice
// questions with their bars beside the open questions with their first answers.
const SurveyResultsOverview = ({
	numbers,
	results,
}: SurveyResultsOverviewProps) => {
	const choiceResults = results.filter((result) => result.question.kind !== 'open');
	const openResults = results.filter((result) => result.question.kind === 'open');
	// The first two choice questions, for the "Meest gekozen" NumberTiles.
	const tileResults = choiceResults.filter((result) => result.question.kind !== 'rating').slice(0, MOST_CHOSEN_TILES);

	return (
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
						key={result.question.key}
						span={{
							default: 6,
							desktop: 4,
						}}
						className={index > 0 ? 'is-hidden' : undefined}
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
								key={result.question.key}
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
								key={result.question.key}
								result={result}
							/>
						))}
					</Stack>
				</Column>
			)}
		</Columns>
	);
};

type SurveyPeopleTableProps = {
	// Who answered with a name, and how many answered anonymously.
	numbers: SurveyNumbers;
};

// "Wie": how many answered anonymously, and who answered with a Discord name or logged in.
const SurveyPeopleTable = ({ numbers }: SurveyPeopleTableProps) => (
	<>
		<p className="body">
			{numbers.modes.anonymous === 1 ? '1 persoon vulde hem anoniem in.' : `${NUMBER_FORMAT.format(numbers.modes.anonymous)} mensen vulden hem anoniem in.`}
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
);

// "Resultaten" starts with the numbers: how many answered, and the most picked choice of the first two choice
// questions. "Wie" names who answered with a Discord name or logged in, and counts the anonymous answers.
const SurveyResults = ({
	survey,
	pages,
	part,
	canEdit,
}: SurveyResultsProps) => {
	const surveyResults = useQuery(surveyResultsQuery(survey.id));

	return (
		<>
			{part === 'vragen' && (
				<Card variant="outline">
					<SurveyPageList items={pages} />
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
					{({ numbers, results }) => (
						<>
							{part === 'resultaten' && (
								<SurveyResultsOverview
									numbers={numbers}
									results={results}
								/>
							)}

							{part === 'wie' && canEdit && <SurveyPeopleTable numbers={numbers} />}
						</>
					)}
				</QueryContent>
			)}
		</>
	);
};

export default SurveyResults;
