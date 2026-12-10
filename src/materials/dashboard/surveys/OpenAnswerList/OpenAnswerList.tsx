import { useInfiniteQuery } from '@tanstack/react-query';
import { useState } from 'react';

import type { AnswerFilter } from '@/data/surveys/surveys';
import { openAnswersQuery } from '@/data/surveys/surveys';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import Button from '@/materials/basics/Button/Button';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import Quote from '@/materials/dashboard/Quote/Quote';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import TextInput from '@/materials/forms/TextInput/TextInput';

// The answers to one open question of a survey, without names: the filter "Met een idee", a search, and the answers
// eight at a time with "Meer laden".

type OpenAnswerListProps = {
	surveyId: number;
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

// One error for every load that fails: the first page, a new search or filter, or "Meer laden"; its retry tries that
// load again. While a new search loads, the list keeps the answers it showed.
const OpenAnswerList = ({
	surveyId,
	questionId,
	answered,
	ideaCount,
}: OpenAnswerListProps) => {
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
			<InlineError
				text="De antwoorden zijn niet geladen."
				onRetry={handleRetry}
			/>
		);
	}

	return (
		<>
			<div className="content-filters">
				<SegmentedControl
					items={[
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
					]}
					value={filter}
					ariaLabel="Welke antwoorden"
					onValueChange={setFilter}
				/>
				<TextInput
					size="small"
					icon="search"
					placeholder="Zoek in de antwoorden"
					aria-label="Zoek in de antwoorden"
					value={search}
					onChange={(change) => setSearch(change.target.value)}
				/>
			</div>

			{texts && texts.length === 0 && (
				<EmptyState
					icon="search"
					text={search.trim() === '' ? 'Nog geen antwoorden.' : 'Geen antwoord met deze woorden.'}
				/>
			)}

			{texts && texts.length > 0 && (
				<Card
					variant="outline"
					className="open-answers-list"
				>
					<div className="content-quotes">
						{texts.map((text, place) => (
							<Quote
								key={place}
								text={text}
							/>
						))}
					</div>
					<div className="open-answers-list-foot">
						<span className="body is-small">{`${texts.length} van ${NUMBER_FORMAT.format(matchCount)}`}</span>
						{answers.hasNextPage && (
							<Button
								variant="outline"
								size="small"
								value="Meer laden"
								onClick={() => answers.fetchNextPage()}
							/>
						)}
					</div>
				</Card>
			)}
		</>
	);
};

export default OpenAnswerList;
