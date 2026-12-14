// SurveyResults is a sent survey, in three tabs: "Resultaten" with its numbers and then its questions page by page, each
// in a chart of its kind with its follow-up questions under it, narrowed to one page or to who gave an answer; "Vragen"
// with its pages and what was asked on them; and "Wie" with who answered with a name. Its page holds the header with
// "Exporteren" and "Sluiten".

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { surveyResultsQuery } from '@/data/surveys/surveys';
import type { SurveyNumbers } from '@/data/surveys/surveys';
import { calculatePercent } from '@/lib/calculatePercent';
import type { SurveyResultsPart } from '@/lib/surveys/buildSurveyUrls';
import { describeSurveyAnswers, describeSurveyFilters, listSurveyQuestionChoices } from '@/lib/surveys/describeSurveyCondition';
import { describeFillMode, FILL_MODES } from '@/lib/surveys/fillModes';
import { getSurveyQuestionTitle, hasSurveyPageRule, listSurveyAnswers, listSurveyQuestions, numberSurveyQuestions } from '@/lib/surveys/surveyPages';
import type { StoredSurveyPage, SurveyCondition } from '@/lib/surveys/surveyPages';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Stack from '@/materials/basics/Stack/Stack';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import Popover from '@/materials/components/Popover/Popover';
import AnswerBars from '@/materials/dashboard/AnswerBars/AnswerBars';
import DataTable from '@/materials/dashboard/DataTable/DataTable';
import type { DataTableItem } from '@/materials/dashboard/DataTable/DataTable';
import NumberTile from '@/materials/dashboard/NumberTile/NumberTile';
import QueryContent from '@/materials/dashboard/QueryContent/QueryContent';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import SurveyPageHead from '@/materials/dashboard/surveys/SurveyPageHead/SurveyPageHead';
import SurveyPageList from '@/materials/dashboard/surveys/SurveyPageList/SurveyPageList';
import SurveyQuestionNumber from '@/materials/dashboard/surveys/SurveyQuestionNumber/SurveyQuestionNumber';
import SurveyResultCard, { isWideSurveyResult } from '@/materials/dashboard/surveys/SurveyResultCard/SurveyResultCard';
import type { SurveyQuestionResult } from '@/materials/dashboard/surveys/SurveyResultCard/SurveyResultCard';
import SurveyRuleLabel from '@/materials/dashboard/surveys/SurveyRuleLabel/SurveyRuleLabel';
import Field from '@/materials/forms/Field/Field';
import Select from '@/materials/forms/Select/Select';
import type { Tables } from '@/types/database.types';

export type SurveyResultsProps = {
	// The sent survey.
	survey: Tables<'surveys'>;
	// Its pages with their questions, in order.
	pages: StoredSurveyPage[];
	// The tab that is open.
	part: SurveyResultsPart;
	// Edit access to "Inhoud": also the "Wie" tab (who answered with a name). With read access the numbers and the
	// answers without names show.
	canEdit: boolean;
};

// A count with a dot per thousand: "1.204".
const NUMBER_FORMAT = new Intl.NumberFormat('nl-NL');

// The choice in the page picker that shows every page.
const ALL_PAGES = 'all';

// "Wie" always counts everyone, whatever "Resultaten" is narrowed to.
const NO_FILTERS: SurveyCondition[] = [];

const describePeople = (count: number): string => (count === 1 ? '1 persoon' : `${NUMBER_FORMAT.format(count)} mensen`);

// The filters with one more; a filter on a question that has one already takes its place.
const addFilter = (filters: SurveyCondition[], added: SurveyCondition): SurveyCondition[] => [
	...filters.filter((each) => each.questionKey !== added.questionKey),
	added,
];

type SurveyResultTilesProps = {
	survey: Tables<'surveys'>;
	numbers: SurveyNumbers;
	// Who the numbers are about while they are narrowed. Defaults to none: everyone who answered.
	filteredText?: string;
};

// The numbers on top: how many answered of how many got it, how many answered every question they were shown, and how
// they filled it in (not on a phone).
const SurveyResultTiles = ({
	survey,
	numbers,
	filteredText,
}: SurveyResultTilesProps) => {
	const { responses, complete, modes, audience_count: audienceCount } = numbers;
	const gotItText = audienceCount === null ? undefined : `van ${NUMBER_FORMAT.format(audienceCount)} die hem kregen · ${calculatePercent(responses, audienceCount)}`;

	return (
		<Columns>
			<Column
				span={{
					default: 6,
					tablet: 4,
				}}
			>
				<NumberTile
					label="Antwoorden"
					value={NUMBER_FORMAT.format(responses)}
					context={filteredText ? `van ${NUMBER_FORMAT.format(survey.response_count)} · ${filteredText}` : gotItText}
				/>
			</Column>
			<Column
				span={{
					default: 6,
					tablet: 4,
				}}
			>
				<NumberTile
					label="Helemaal ingevuld"
					value={calculatePercent(complete, responses)}
					context={`${NUMBER_FORMAT.format(complete)} van ${NUMBER_FORMAT.format(responses)}`}
				/>
			</Column>
			<Column
				span={{
					default: 12,
					tablet: 4,
				}}
				className="is-hidden"
			>
				<Card
					variant="outline"
					title="Zo ingevuld"
				>
					<AnswerBars
						size="small"
						total={responses}
						items={FILL_MODES.filter((fillMode) => survey.fill_modes.includes(fillMode.value)).map((fillMode) => ({
							label: describeFillMode(fillMode.value),
							count: modes[fillMode.value],
						}))}
					/>
				</Card>
			</Column>
		</Columns>
	);
};

type SurveyFilterPopoverProps = {
	pages: StoredSurveyPage[];
	// Whether a filter is on already: the button then says "Nog een filter".
	hasFilters: boolean;
	// Called with the filter that was chosen.
	onAdd: (filter: SurveyCondition) => void;
};

// "Filter op een antwoord": a question that has answers to pick (every kind but open) and one of its answers. The
// results then count only who gave it.
const SurveyFilterPopover = ({
	pages,
	hasFilters,
	onAdd,
}: SurveyFilterPopoverProps) => {
	const [isOpen, setIsOpen] = useState(false);
	const [questionKey, setQuestionKey] = useState<string | null>(null);
	const [answerPlace, setAnswerPlace] = useState<string | null>(null);
	const choosable = listSurveyQuestions(pages).filter(({ asked }) => asked.kind !== 'open');
	const chosen = choosable.find(({ asked }) => asked.key === questionKey)?.asked;

	const handleOpenChange = (open: boolean) => {
		setIsOpen(open);
		setQuestionKey(null);
		setAnswerPlace(null);
	};

	const handleConfirm = () => {
		if (chosen && answerPlace !== null) {
			onAdd({
				questionKey: chosen.key,
				operator: 'is',
				values: [Number(answerPlace)],
			});
		}

		handleOpenChange(false);
	};

	return (
		<Popover
			open={isOpen}
			onOpenChange={handleOpenChange}
			trigger={(
				<Button
					variant="outline"
					size="small"
					icon={hasFilters ? 'plus' : 'filter'}
					value={hasFilters ? 'Nog een filter' : 'Filter op een antwoord'}
				/>
			)}
			title="Filter op een antwoord"
			text="Elk getal telt dan alleen wie dat antwoord gaf."
			confirmLabel="Filteren"
			isConfirmDisabled={!chosen || answerPlace === null}
			onConfirm={handleConfirm}
		>
			<Field label="Vraag">
				<Select
					size="small"
					placeholder="Kies een vraag"
					items={listSurveyQuestionChoices(pages, choosable)}
					value={questionKey}
					onValueChange={(key) => {
						setQuestionKey(key);
						setAnswerPlace(null);
					}}
				/>
			</Field>
			<Field label="Antwoord">
				<Select
					size="small"
					placeholder="Kies een antwoord"
					items={(chosen ? listSurveyAnswers(chosen) : []).map((answer) => ({
						value: String(answer.place),
						label: answer.word,
					}))}
					value={answerPlace}
					disabled={!chosen}
					onValueChange={setAnswerPlace}
				/>
			</Field>
		</Popover>
	);
};

type SurveyResultsBarProps = {
	pages: StoredSurveyPage[];
	// The page that shows, or every page (ALL_PAGES).
	pageKey: string;
	filters: SurveyCondition[];
	onPageChange: (pageKey: string) => void;
	onAddFilter: (filter: SurveyCondition) => void;
	onRemoveFilter: (filter: SurveyCondition) => void;
};

// Above the questions: which page shows, when there is more than one, and the filters, each a chip with a cross, then
// the button that adds one.
const SurveyResultsBar = ({
	pages,
	pageKey,
	filters,
	onPageChange,
	onAddFilter,
	onRemoveFilter,
}: SurveyResultsBarProps) => {
	const listedQuestions = listSurveyQuestions(pages);
	const questionNumbers = numberSurveyQuestions(pages);

	return (
		<div className="survey-results-bar">
			{pages.length > 1 && (
				<SegmentedControl
					ariaLabel="Welke pagina"
					value={pageKey}
					onValueChange={onPageChange}
					items={[
						{
							value: ALL_PAGES,
							label: 'Alles',
						},
						...pages.map((page, place) => ({
							value: page.key,
							label: page.title ? `${place + 1} · ${page.title}` : `Pagina ${place + 1}`,
						})),
					]}
				/>
			)}
			<div className="survey-results-filters">
				{filters.map((filter) => {
					const asked = listedQuestions.find((listed) => listed.asked.key === filter.questionKey)?.asked;
					const number = questionNumbers.get(filter.questionKey);

					return asked && (
						<span
							key={filter.questionKey}
							className="survey-results-chip"
						>
							{number !== undefined && (
								<SurveyQuestionNumber
									value={number}
									kind={asked.kind}
								/>
							)}
							{number === undefined && <Icon name="branch" />}
							<span className="survey-results-chip-question">{getSurveyQuestionTitle(asked)}</span>
							<span>
								{'is '}
								<strong className="survey-results-chip-answer">{describeSurveyAnswers(asked, filter.values)}</strong>
							</span>
							<Button
								variant="text"
								size="compact"
								icon="close"
								ariaLabel={`Filter op ${getSurveyQuestionTitle(asked)} weghalen`}
								onClick={() => onRemoveFilter(filter)}
							/>
						</span>
					);
				})}
				<SurveyFilterPopover
					pages={pages}
					hasFilters={filters.length > 0}
					onAdd={onAddFilter}
				/>
			</div>
		</div>
	);
};

// One page of a sent survey's results, as its loader shapes it: the page, its place, how many it showed to, and its
// questions with their numbers.
export type SurveyResultPageItem = {
	page: StoredSurveyPage;
	// Its place among the pages, from 0, for "Pagina 2".
	place: number;
	people: number;
	results: SurveyQuestionResult[];
};

type SurveyResultPageProps = {
	// The page with its questions' numbers.
	item: SurveyResultPageItem;
	// Every page of the survey, for its rule.
	pages: StoredSurveyPage[];
	// Narrows the results to who gave an answer ("Alleen Nee").
	onFilter: (filter: SurveyCondition) => void;
};

// One page of the survey: its number and name, the rule that can skip it, how many it showed to, and a card per
// question.
const SurveyResultPage = ({
	item,
	pages,
	onFilter,
}: SurveyResultPageProps) => (
	<section className="survey-results-page">
		<div className="survey-results-page-head">
			<SurveyPageHead
				page={item.page}
				pages={pages}
				place={item.place}
			/>
			{hasSurveyPageRule(item.page) && (
				<SurveyRuleLabel
					page={item.page}
					pages={pages}
					wording="only"
					problems={[]}
				/>
			)}
			<span className="survey-results-people">{describePeople(item.people)}</span>
		</div>
		<Columns>
			{item.results.map((result) => (
				<Column
					key={result.question.key}
					span={{
						default: 12,
						desktop: isWideSurveyResult(result) ? 12 : 6,
					}}
				>
					<SurveyResultCard
						result={result}
						onFilter={(place) => onFilter({
							questionKey: result.question.key,
							operator: 'is',
							values: [place],
						})}
					/>
				</Column>
			))}
		</Columns>
	</section>
);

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

// The page picker and the filters stand outside the frame of the results and need only the pages, so they show at once
// and a filter that fails to load can still be taken away; while new filters load, the results shown stay until the
// new ones are there.
const SurveyResults = ({
	survey,
	pages,
	part,
	canEdit,
}: SurveyResultsProps) => {
	const [filters, setFilters] = useState<SurveyCondition[]>([]);
	const [pageKey, setPageKey] = useState(ALL_PAGES);
	const surveyResults = useQuery(surveyResultsQuery(survey.id, part === 'resultaten' ? filters : NO_FILTERS));

	const handleAddFilter = (added: SurveyCondition) => setFilters(addFilter(filters, added));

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

			{part === 'wie' && canEdit && (
				<QueryContent
					query={surveyResults}
					failedText="De resultaten zijn niet geladen."
				>
					{({ numbers }) => <SurveyPeopleTable numbers={numbers} />}
				</QueryContent>
			)}

			{part === 'resultaten' && (
				<Stack className="survey-results">
					{surveyResults.data && (
						<SurveyResultTiles
							survey={survey}
							numbers={surveyResults.data.numbers}
							filteredText={filters.length > 0 ? describeSurveyFilters(pages, filters) : undefined}
						/>
					)}
					<SurveyResultsBar
						pages={pages}
						pageKey={pageKey}
						filters={filters}
						onPageChange={setPageKey}
						onAddFilter={handleAddFilter}
						onRemoveFilter={(removed) => setFilters(filters.filter((each) => each !== removed))}
					/>
					<QueryContent
						query={surveyResults}
						failedText="De resultaten zijn niet geladen."
					>
						{({ resultPages }) => resultPages
							.filter((item) => pageKey === ALL_PAGES || item.page.key === pageKey)
							.map((item) => (
								<SurveyResultPage
									key={item.page.key}
									item={item}
									pages={pages}
									onFilter={handleAddFilter}
								/>
							))}
					</QueryContent>
				</Stack>
			)}
		</>
	);
};

export default SurveyResults;
