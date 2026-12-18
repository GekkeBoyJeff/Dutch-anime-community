// SurveyQuestionChart is the numbers of one question of a survey drawn the way its kind reads best: yes or no as two
// percentages over one shared bar, a score as its average beside a bar per score from the highest down, one or more
// choices as a bar per answer, and a long list as its five most picked with the rest taken together. The bar of an
// answer that opens a follow-up question says so. A survey's results, a con's "Enquête" page and the pdf show it; an
// open question has no chart, because its card shows what was written.

import { useState } from 'react';
import type { CSSProperties } from 'react';

import { calculatePercent } from '@/lib/calculatePercent';
import { classNames } from '@/lib/classNames';
import { calculateSurveyAverage, DEFAULT_SCALE_MAX, formatSurveyAverage, getSurveyQuestionTitle, listSurveyAnswers } from '@/lib/surveys/surveyPages';
import type { SurveyAnswerOption, SurveyAsked, SurveyFollowUp } from '@/lib/surveys/surveyPages';
import Button from '@/materials/basics/Button/Button';
import Rating from '@/materials/basics/Rating/Rating';
import AnswerBars from '@/materials/dashboard/AnswerBars/AnswerBars';
import type { AnswerBar, AnswerBarNote } from '@/materials/dashboard/AnswerBars/AnswerBars';

// A follow-up question of the chart's question, with how many answered it: a note on the bars of the answers that open
// it.
export type SurveyFollowUpCount = {
	question: SurveyFollowUp;
	answered: number;
};

export type SurveyQuestionChartProps = {
	// A question or follow-up question of any kind but open.
	question: SurveyAsked;
	// How many gave each answer it can have, in the order listSurveyAnswers() lists them.
	counts: number[];
	// How many answered it: the 100% of every share.
	answered: number;
	// Its follow-up questions with how many answered each. Defaults to none.
	followUps?: SurveyFollowUpCount[];
	// 'small' under the question a follow-up question hangs under: smaller numbers and lower bars. Defaults to
	// 'default'.
	size?: 'default' | 'small';
	// Narrows the results to who gave one answer of a question with one choice, from "Alleen Nee" on its bar, with that
	// answer's place. Defaults to none: no such button.
	onFilter?: (place: number) => void;
	// A long list shows every answer, the most picked first, without "Alle 12 keuzes", as on paper. Defaults to false:
	// its five most picked and the rest together, with "Alle 12 keuzes" to show them all.
	isEveryChoiceShown?: boolean;
};

// A count with a dot per thousand: "1.204".
const NUMBER_FORMAT = new Intl.NumberFormat('nl-NL');

// How many answers of a list show before the rest are taken together.
const LIST_SHOWN = 5;

// How many stars the average of a score shows, whatever its scale.
const STARS = 5;

const describePeople = (count: number): string => (count === 1 ? '1 persoon' : `${NUMBER_FORMAT.format(count)} mensen`);

// The note on the bar of each answer that opens a follow-up question: its title and how many answered it when that
// answer alone opens it ("Waarom niet? · 14"), only the branch when more answers do, because the count is theirs
// together and the follow-up question's own part under the chart names it. A follow-up question shown when its answer
// is filled in or not, or at every answer but some, gets none.
const buildNotes = (followUps: SurveyFollowUpCount[]): Map<number, AnswerBarNote> => {
	const notes = new Map<number, AnswerBarNote>();

	for (const { question, answered } of followUps) {
		const { operator, values } = question.showWhen;
		const title = getSurveyQuestionTitle(question);
		const isOneAnswer = values.length === 1;

		for (const place of operator === 'is' ? values : []) {
			if (!notes.has(place)) {
				notes.set(place, {
					value: isOneAnswer ? `${title} · ${NUMBER_FORMAT.format(answered)}` : title,
					icon: 'branch',
					isIconOnly: !isOneAnswer,
				});
			}
		}
	}

	return notes;
};

type SurveyYesNoChartProps = {
	// Its two answers with how many gave each.
	answers: SurveyAnswerOption[];
	counts: number[];
	answered: number;
};

// Yes or no: each answer with its share and how many gave it, over one bar split between them.
const SurveyYesNoChart = ({
	answers,
	counts,
	answered,
}: SurveyYesNoChartProps) => (
	<>
		<div className="survey-question-chart-shares">
			{answers.map((answer, index) => (
				<p
					key={answer.place}
					className="survey-question-chart-share"
				>
					<span className="survey-question-chart-word">{answer.word}</span>
					<span className="survey-question-chart-percent">{calculatePercent(counts[index] ?? 0, answered)}</span>
					<span className="survey-question-chart-people">{describePeople(counts[index] ?? 0)}</span>
				</p>
			))}
		</div>
		<span
			className="survey-question-chart-split"
			style={{ '--survey-question-chart-first-share': calculatePercent(counts[0] ?? 0, answered) } as CSSProperties}
		/>
	</>
);

type SurveyRatingChartProps = {
	question: SurveyAsked;
	answers: SurveyAnswerOption[];
	counts: number[];
	answered: number;
	notes: Map<number, AnswerBarNote>;
	size: 'default' | 'small';
};

// A score: its average, as a number and in stars, beside a bar per score from the highest down, with the words at the
// ends of the scale beside the highest and the lowest.
const SurveyRatingChart = ({
	question,
	answers,
	counts,
	answered,
	notes,
	size,
}: SurveyRatingChartProps) => {
	const scaleMax = question.scaleMax ?? DEFAULT_SCALE_MAX;
	const average = calculateSurveyAverage(question, counts, answered);
	const averageText = formatSurveyAverage(average);

	// The words at the ends of the scale, beside the highest and the lowest score.
	const findScaleWord = (place: number): string | undefined => {
		if (place === scaleMax) {
			return question.highLabel;
		}

		return place === 1 ? question.lowLabel : undefined;
	};

	const bars: AnswerBar[] = answers.map((answer, index) => ({
		label: answer.word,
		detail: findScaleWord(answer.place),
		count: counts[index] ?? 0,
		note: notes.get(answer.place),
	}));

	return (
		<>
			<div className="survey-question-chart-average">
				<p className="survey-question-chart-score">
					{averageText}
					<span className="survey-question-chart-scale">{`/ ${scaleMax}`}</span>
				</p>
				<Rating
					value={((average ?? 0) / scaleMax) * STARS}
					max={STARS}
					ariaLabel={`Gemiddeld ${averageText} van ${scaleMax}`}
				/>
				<span className="survey-question-chart-people">{answered === 1 ? '1 antwoord' : `${NUMBER_FORMAT.format(answered)} antwoorden`}</span>
			</div>
			<AnswerBars
				items={bars.toReversed()}
				total={answered}
				size={size}
			/>
		</>
	);
};

// The bars of a long list, the most picked first: the first few and the rest taken together ("7 andere keuzes"), or,
// once every answer shows, all of them.
const buildListBars = (bars: AnswerBar[], isAllShown: boolean): AnswerBar[] => {
	const sortedBars = bars.toSorted((first, second) => second.count - first.count);
	const restBars = sortedBars.slice(LIST_SHOWN);
	let restCount = 0;

	if (isAllShown) {
		return sortedBars;
	}

	for (const bar of restBars) {
		restCount += bar.count;
	}

	return [
		...sortedBars.slice(0, LIST_SHOWN),
		{
			label: `${restBars.length} andere keuzes`,
			count: restCount,
		},
	];
};

type SurveyChoiceChartProps = {
	question: SurveyAsked;
	answers: SurveyAnswerOption[];
	counts: number[];
	answered: number;
	notes: Map<number, AnswerBarNote>;
	size: 'default' | 'small';
	onFilter?: (place: number) => void;
	isEveryChoiceShown: boolean;
};

// One or more choices, or a list: a bar per answer in its own order, "Iets anders" last. A long list shows its most
// picked answers first and the rest together, until "Alle 12 keuzes" shows every answer. With more choices allowed, a
// line says why the shares add up to more than 100%.
const SurveyChoiceChart = ({
	question,
	answers,
	counts,
	answered,
	notes,
	size,
	onFilter,
	isEveryChoiceShown,
}: SurveyChoiceChartProps) => {
	const [isAllShown, setIsAllShown] = useState(false);
	const bars: AnswerBar[] = answers.map((answer, index) => ({
		label: answer.word,
		count: counts[index] ?? 0,
		note: notes.get(answer.place),
		action: onFilter && question.kind === 'single'
			? {
				value: `Alleen ${answer.word}`,
				icon: 'filter',
				variant: 'tertiary',
				size: 'compact',
				onClick: () => onFilter(answer.place),
			}
			: undefined,
	}));
	const isLongList = question.kind === 'list' && bars.length > LIST_SHOWN + 1;
	let pickedCount = 0;

	for (const bar of bars) {
		pickedCount += bar.count;
	}

	return (
		<>
			<AnswerBars
				items={isLongList ? buildListBars(bars, isAllShown || isEveryChoiceShown) : bars}
				total={answered}
				size={size}
			/>
			{question.kind === 'multiple' && pickedCount > answered && (
				<p className="survey-question-chart-note">Meer antwoorden kon, dus samen is het meer dan 100%.</p>
			)}
			{isLongList && !isEveryChoiceShown && (
				<Button
					variant="text"
					size="compact"
					value={isAllShown ? 'Minder keuzes' : `Alle ${bars.length} keuzes`}
					icon={isAllShown ? 'chevron-up' : 'chevron-down'}
					iconPosition="end"
					ariaExpanded={isAllShown}
					onClick={() => setIsAllShown(!isAllShown)}
				/>
			)}
		</>
	);
};

// Every answer it can have comes from listSurveyAnswers(), so "Iets anders" and a scale up to 10 show as the database
// counted them.
const SurveyQuestionChart = ({
	question,
	counts,
	answered,
	followUps = [],
	size = 'default',
	onFilter,
	isEveryChoiceShown = false,
}: SurveyQuestionChartProps) => {
	const answers = listSurveyAnswers(question);
	const notes = buildNotes(followUps);

	if (question.kind === 'open') {
		return null;
	}

	return (
		<div className={classNames('survey-question-chart', `is-${question.kind}`, size === 'small' && 'is-small')}>
			{question.kind === 'yes_no' && (
				<SurveyYesNoChart
					answers={answers}
					counts={counts}
					answered={answered}
				/>
			)}
			{question.kind === 'rating' && (
				<SurveyRatingChart
					question={question}
					answers={answers}
					counts={counts}
					answered={answered}
					notes={notes}
					size={size}
				/>
			)}
			{(question.kind === 'single' || question.kind === 'multiple' || question.kind === 'list') && (
				<SurveyChoiceChart
					question={question}
					answers={answers}
					counts={counts}
					answered={answered}
					notes={notes}
					size={size}
					onFilter={onFilter}
					isEveryChoiceShown={isEveryChoiceShown}
				/>
			)}
		</div>
	);
};

export default SurveyQuestionChart;
