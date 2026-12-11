// SurveyOpenAnswerList is the answers to one open question of a survey, without names: the filter "Met een idee", a
// search, and the answers eight at a time with "Meer laden".

import { useInfiniteQuery } from '@tanstack/react-query';
import { useState } from 'react';

import type { AnswerFilter } from '@/data/surveys/surveys';
import { openAnswersQuery } from '@/data/surveys/surveys';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import Button from '@/materials/basics/Button/Button';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import FilterBar from '@/materials/dashboard/FilterBar/FilterBar';
import QuoteList from '@/materials/dashboard/QuoteList/QuoteList';

export type SurveyOpenAnswerListProps = {
	// The survey the question is in.
	surveyId: number;
	// The open question whose answers show.
	questionId: number;
	// How many answered the question, beside "Alles".
	answered: number;
	// How many answers are more than a plain no, beside "Met een idee".
	ideaCount: number;
};

// How long after the last keystroke the search runs.
const SEARCH_DELAY = 300;

// A count with a dot per thousand: "1.204".
const NUMBER_FORMAT = new Intl.NumberFormat('nl-NL');

type SurveyAnswerCardProps = {
	// The answers loaded so far, in the order they came in.
	texts: string[];
	// How many answers match the filter and the search.
	matchCount: number;
	// Whether more answers can load.
	hasMore: boolean;
	// Loads the next answers ("Meer laden").
	onMore: () => void;
};

// The card with the answers as quotes, how many of how many show, and "Meer laden".
const SurveyAnswerCard = ({
	texts,
	matchCount,
	hasMore,
	onMore,
}: SurveyAnswerCardProps) => (
	<Card variant="outline">
		<QuoteList items={texts} />
		<div className="survey-open-answer-list-foot">
			<span className="body is-small">{`${texts.length} van ${NUMBER_FORMAT.format(matchCount)}`}</span>
			{hasMore && (
				<Button
					variant="outline"
					size="small"
					value="Meer laden"
					onClick={onMore}
				/>
			)}
		</div>
	</Card>
);

// One error for every load that fails: the first page, a new search or filter, or "Meer laden"; its retry tries that
// load again. While a new search loads, the list keeps the answers it showed.
const SurveyOpenAnswerList = ({
	surveyId,
	questionId,
	answered,
	ideaCount,
}: SurveyOpenAnswerListProps) => {
	const [search, setSearch] = useState('');
	const searchedText = useDebouncedValue(search, SEARCH_DELAY);
	const [filter, setFilter] = useState<AnswerFilter>('all');
	const answers = useInfiniteQuery(openAnswersQuery(surveyId, questionId, filter, searchedText));
	const texts = answers.data?.texts;
	const matchCount = answers.data?.count ?? 0;

	const handleRetry = () => {
		if (answers.isFetchNextPageError) {
			answers.fetchNextPage();
			return;
		}

		answers.refetch();
	};

	if (answers.isError) {
		return (
			<div className="survey-open-answer-list">
				<InlineError
					text="De antwoorden zijn niet geladen."
					onRetry={handleRetry}
				/>
			</div>
		);
	}

	return (
		<div className="survey-open-answer-list">
			<FilterBar
				filters={{
					items: [
						{
							value: 'all',
							label: 'Alles',
							count: answered,
						},
						{
							value: 'idea',
							label: 'Met een idee',
							count: ideaCount,
						},
					],
					value: filter,
					ariaLabel: 'Welke antwoorden',
					onValueChange: setFilter,
				}}
				search={{
					value: search,
					placeholder: 'Zoek in de antwoorden',
					ariaLabel: 'Zoek in de antwoorden',
					onValueChange: setSearch,
				}}
			/>

			{texts && texts.length === 0 && (
				<EmptyState
					icon="search"
					text={search.trim() === '' ? 'Nog geen antwoorden.' : 'Geen antwoord met deze woorden.'}
				/>
			)}

			{texts && texts.length > 0 && (
				<SurveyAnswerCard
					texts={texts}
					matchCount={matchCount}
					hasMore={answers.hasNextPage}
					onMore={() => answers.fetchNextPage()}
				/>
			)}
		</div>
	);
};

export default SurveyOpenAnswerList;
