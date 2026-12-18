// SurveyResultCard is the results of one question of a survey in a card: its number, its title, its kind and how many
// answered it; its chart, or the first open answers as cards with a link to all of them; and each follow-up question
// with its own small chart or first answers, under the chart or beside the cards of answers.

import { classNames } from '@/lib/classNames';
import { describeSurveyCondition } from '@/lib/surveys/describeSurveyCondition';
import type { SurveySkip } from '@/lib/surveys/describeSurveyCondition';
import { getQuestionKind } from '@/lib/surveys/questionKinds';
import { getSurveyQuestionTitle } from '@/lib/surveys/surveyPages';
import type { SurveyQuestion } from '@/lib/surveys/surveyPages';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Link from '@/materials/basics/Link/Link';
import Stack from '@/materials/basics/Stack/Stack';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import SurveyAnswer from '@/materials/dashboard/surveys/SurveyAnswer/SurveyAnswer';
import type { SurveyAnswerProps } from '@/materials/dashboard/surveys/SurveyAnswer/SurveyAnswer';
import SurveyQuestionChart from '@/materials/dashboard/surveys/SurveyQuestionChart/SurveyQuestionChart';
import type { SurveyFollowUpCount } from '@/materials/dashboard/surveys/SurveyQuestionChart/SurveyQuestionChart';
import SurveyQuestionNumber from '@/materials/dashboard/surveys/SurveyQuestionNumber/SurveyQuestionNumber';

// One follow-up question with its numbers and, when it is open, its first answers.
export type SurveyFollowUpResult = SurveyFollowUpCount & {
	// How many gave each answer it can have, in order; none when it is open.
	counts: number[];
	// Its first answers with who gave them, when it is open; none otherwise.
	firstAnswers: SurveyAnswerProps[];
	// The page of all its answers, for "Alle 11" when it is open. Defaults to none: no link, as on paper.
	answersUrl?: string;
};

// One question of a survey with its numbers, its follow-up questions and, for an open question, its first answers.
export type SurveyQuestionResult = {
	// The page of all its answers, for "Alle 64" when it is open. Defaults to none: no link, as on paper.
	answersUrl?: string;
	// Its number in the survey, from 1.
	number: number;
	question: SurveyQuestion;
	// How many answered it.
	answered: number;
	// How many its page showed to, for "148 antwoorden van 152" when fewer answered.
	shownTo: number;
	// How many gave each answer it can have (each choice, "Iets anders" last, or each score), in order; none for an open
	// question.
	counts: number[];
	// The first answers to an open question with who gave them; none for any other question.
	firstAnswers: SurveyAnswerProps[];
	followUps: SurveyFollowUpResult[];
	// For a yes-or-no question a later page's rule looks at: who that rule sent past the page. Defaults to none.
	skip?: SurveySkip;
	// A long list shows every answer instead of its five most picked with "Alle 12 keuzes", as on paper, where nothing
	// can be clicked. Defaults to false.
	isEveryChoiceShown?: boolean;
};

export type SurveyResultCardProps = {
	// The question with its numbers, follow-up questions and first answers.
	result: SurveyQuestionResult;
	// Narrows the results to who gave one answer, from "Alleen Nee" on a bar of a question with one choice. Defaults to
	// none: no such button.
	onFilter?: (place: number) => void;
};

// Whether a card takes the whole width of the page: yes or no, beside who it sent past a page, and the cards of open
// answers. The other cards take half of it from the desktop width up, two side by side.
export const isWideSurveyResult = (result: SurveyQuestionResult): boolean => result.question.kind === 'yes_no' || result.question.kind === 'open';

// A count with a dot per thousand: "1.204".
const NUMBER_FORMAT = new Intl.NumberFormat('nl-NL');

const describeAnswerCount = (count: number): string => (count === 1 ? '1 antwoord' : `${NUMBER_FORMAT.format(count)} antwoorden`);

type SurveyFollowUpPartProps = {
	// The question it hangs under, for when it shows ("Bij 1 of 2").
	parent: SurveyQuestion;
	followUp: SurveyFollowUpResult;
	// Whether it stands in a card beside the cards of an open question's answers instead of under a chart: its title
	// then takes a line of its own, without how many answered it. Defaults to false.
	isBeside?: boolean;
};

// One follow-up question of a question's results: when it showed, its title and how many answered it; then its first
// answers, one under the other, with "Alle 11", or a small chart.
const SurveyFollowUpPart = ({
	parent,
	followUp,
	isBeside = false,
}: SurveyFollowUpPartProps) => {
	const { question, answered, counts, firstAnswers, answersUrl } = followUp;

	return (
		<section className={classNames('survey-result-card-follow-up', isBeside && 'is-beside')}>
			<header className="survey-result-card-follow-up-head">
				<Icon name="branch" />
				<span className="survey-result-card-condition">{describeSurveyCondition(parent, question.showWhen)}</span>
				<Title
					text={getSurveyQuestionTitle(question)}
					size="caption"
					element="h4"
				/>
				{!isBeside && (
					<span className="survey-result-card-count">{describeAnswerCount(answered)}</span>
				)}
			</header>
			{question.kind === 'open' && firstAnswers.length > 0 && (
				<div className="survey-result-card-answers">
					{firstAnswers.map((answer, place) => (
						<SurveyAnswer
							key={place}
							text={answer.text}
							caption={answer.caption}
						/>
					))}
				</div>
			)}
			{question.kind === 'open' && answered > 0 && answersUrl && (
				<Link
					value={`Alle ${NUMBER_FORMAT.format(answered)}`}
					url={answersUrl}
					icon="arrow-right"
				/>
			)}
			{question.kind !== 'open' && (
				<SurveyQuestionChart
					question={question}
					counts={counts}
					answered={answered}
					size="small"
				/>
			)}
		</section>
	);
};

type SurveyOpenQuestionPartProps = {
	// The open question, for when its follow-up questions show ("Als ingevuld").
	question: SurveyQuestion;
	firstAnswers: SurveyAnswerProps[];
	followUps: SurveyFollowUpResult[];
};

// An open question's first answers as cream cards, three in a row on a desktop, and its follow-up questions in cards
// beside them.
const SurveyOpenQuestionPart = ({
	question,
	firstAnswers,
	followUps,
}: SurveyOpenQuestionPartProps) => (
	<Columns>
		<Column
			span={{
				default: 12,
				desktop: followUps.length > 0 ? 9 : 12,
			}}
		>
			{firstAnswers.length > 0 && (
				<Columns>
					{firstAnswers.map((answer, place) => (
						<Column
							key={place}
							span={{
								default: 12,
								tablet: 6,
								desktop: 4,
							}}
						>
							<Card variant="filled">
								<SurveyAnswer
									text={answer.text}
									caption={answer.caption}
								/>
							</Card>
						</Column>
					))}
				</Columns>
			)}
			{firstAnswers.length === 0 && (
				<p className="body is-small">Nog geen antwoorden.</p>
			)}
		</Column>
		{followUps.length > 0 && (
			<Column
				span={{
					default: 12,
					desktop: 3,
				}}
			>
				<Stack>
					{followUps.map((followUp) => (
						<Card
							key={followUp.question.key}
							variant="filled"
						>
							<SurveyFollowUpPart
								parent={question}
								followUp={followUp}
								isBeside
							/>
						</Card>
					))}
				</Stack>
			</Column>
		)}
	</Columns>
);

// "148 antwoorden van 152" says how many of those its page showed to answered; when all did, only the count.
const SurveyResultCard = ({
	result,
	onFilter,
}: SurveyResultCardProps) => {
	const { answersUrl, number, question, answered, shownTo, counts, firstAnswers, followUps, skip, isEveryChoiceShown } = result;
	const isOpenQuestion = question.kind === 'open';
	const answeredText = answered < shownTo ? `${describeAnswerCount(answered)} van ${NUMBER_FORMAT.format(shownTo)}` : describeAnswerCount(answered);

	return (
		<Card
			variant="outline"
			ariaLabel={getSurveyQuestionTitle(question)}
			className="survey-result-card"
		>
			<header className="survey-result-card-head">
				<SurveyQuestionNumber
					value={number}
					kind={question.kind}
				/>
				<div className="survey-result-card-heading">
					<Title
						text={getSurveyQuestionTitle(question)}
						size="card"
						element="h3"
					/>
					<p className="survey-result-card-line">{`${getQuestionKind(question.kind).label} · ${answeredText}`}</p>
				</div>
				{isOpenQuestion && answered > 0 && answersUrl && (
					<Link
						value={`Alle ${NUMBER_FORMAT.format(answered)}`}
						url={answersUrl}
						icon="arrow-right"
					/>
				)}
			</header>
			{isOpenQuestion && (
				<SurveyOpenQuestionPart
					question={question}
					firstAnswers={firstAnswers}
					followUps={followUps}
				/>
			)}
			{!isOpenQuestion && (
				<Columns>
					<Column
						span={{
							default: 12,
							desktop: skip ? 7 : 12,
						}}
					>
						<SurveyQuestionChart
							question={question}
							counts={counts}
							answered={answered}
							followUps={followUps}
							onFilter={onFilter}
							isEveryChoiceShown={isEveryChoiceShown}
						/>
					</Column>
					{skip && (
						<Column
							span={{
								default: 12,
								desktop: 5,
							}}
						>
							<p className="survey-result-card-skip">
								<Icon name="branch" />
								<span>
									<strong className="survey-result-card-skip-title">{skip.title}</strong>
									{` ${skip.text}`}
								</span>
							</p>
						</Column>
					)}
				</Columns>
			)}
			{!isOpenQuestion && followUps.map((followUp) => (
				<SurveyFollowUpPart
					key={followUp.question.key}
					parent={question}
					followUp={followUp}
				/>
			))}
		</Card>
	);
};

export default SurveyResultCard;
