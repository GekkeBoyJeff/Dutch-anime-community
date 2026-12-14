// SurveyOpenAnswerList is the answers to one open question or open follow-up question of a survey as cards, eleven at a
// time, each with who gave it and, under a follow-up question that several answers open, the answer that opened it; the
// last card says how many show with "Meer laden", or that these were all of them.

import { useInfiniteQuery } from '@tanstack/react-query';

import { openAnswersQuery } from '@/data/surveys/surveys';
import type { SurveyAnswerSelection } from '@/data/surveys/surveys';
import type { SurveyAsked, SurveyQuestion } from '@/lib/surveys/surveyPages';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import type { ResponsiveSpan } from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';

// One answer as its card shows it.
export type SurveyOpenAnswerItem = {
	// What was written.
	text: string;
	// Who gave it: "Anoniem", "Discord-naam" or "Ingelogd", or for edit access the name it was given with.
	answeredBy: string;
	// Under a follow-up question that several answers open, the answer that opened it ("Gaf een 2"); none otherwise.
	openingAnswer?: string;
};

export type SurveyOpenAnswerListProps = {
	// The survey the question is in.
	surveyId: number;
	// The open question or open follow-up question whose answers show.
	asked: SurveyAsked;
	// The question a follow-up question hangs under, for the answer that opened each ("Gaf een 2"). Defaults to none: a
	// question of its own.
	parent?: SurveyQuestion;
	// Which answers show: those of who gave the filtered answers, opened by one answer above, holding a searched text.
	selection: SurveyAnswerSelection;
	// A line under "Dat waren ze, alle 11." on the last card, such as what "Exporteren" makes of them. Defaults to none.
	endText?: string;
};

// A count with a dot per thousand: "1.204".
const NUMBER_FORMAT = new Intl.NumberFormat('nl-NL');

// One answer per card, three in a row on a desktop, two on a tablet, one on a phone; the last card takes a cell too.
const ANSWER_SPAN: ResponsiveSpan = {
	default: 12,
	tablet: 6,
	desktop: 4,
};

// What the last card says once every answer shows.
const describeAllShown = (count: number): string => (count === 1 ? 'Dat was het enige antwoord.' : `Dat waren ze, alle ${NUMBER_FORMAT.format(count)}.`);

// Why no answer shows: none holds the searched words, none came from who gave the filtered answers, or none came yet.
const describeNoAnswers = (selection: SurveyAnswerSelection): string => {
	if (selection.search.trim() !== '') {
		return 'Geen antwoord met deze woorden.';
	}

	if (selection.filters.length > 0) {
		return 'Niemand binnen het filter gaf hier antwoord.';
	}

	return 'Nog geen antwoorden.';
};

// One error for every load that fails: the first answers, another selection, or "Meer laden"; its retry tries that
// load again. While another selection loads, the list keeps the answers it showed, and while the first answers load it
// shows nothing.
const SurveyOpenAnswerList = ({
	surveyId,
	asked,
	parent,
	selection,
	endText,
}: SurveyOpenAnswerListProps) => {
	const answers = useInfiniteQuery(openAnswersQuery(surveyId, asked, selection, parent));
	const items = answers.data?.items;
	const count = answers.data?.count ?? 0;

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

	if (!items) {
		return null;
	}

	if (items.length === 0) {
		return (
			<EmptyState
				icon="search"
				text={describeNoAnswers(selection)}
			/>
		);
	}

	return (
		<Columns className="survey-open-answer-list">
			{items.map((item, place) => (
				<Column
					key={place}
					span={ANSWER_SPAN}
				>
					<Card variant="outline">
						<p className="body">{item.text}</p>
						<div className="survey-open-answer-list-by">
							{item.openingAnswer && (
								<Tag
									value={item.openingAnswer}
									isPill
								/>
							)}
							{item.answeredBy}
						</div>
					</Card>
				</Column>
			))}
			<Column span={ANSWER_SPAN}>
				<Card variant="filled">
					<div className="survey-open-answer-list-end">
						<Title
							value={answers.hasNextPage ? `${items.length} van ${NUMBER_FORMAT.format(count)}` : describeAllShown(count)}
							size="card"
							element="p"
						/>
						{!answers.hasNextPage && endText && (
							<p className="survey-open-answer-list-end-line body is-small">{endText}</p>
						)}
						{answers.hasNextPage && (
							<Button
								variant="outline"
								value="Meer laden"
								onClick={() => answers.fetchNextPage()}
							/>
						)}
					</div>
				</Card>
			</Column>
		</Columns>
	);
};

export default SurveyOpenAnswerList;
