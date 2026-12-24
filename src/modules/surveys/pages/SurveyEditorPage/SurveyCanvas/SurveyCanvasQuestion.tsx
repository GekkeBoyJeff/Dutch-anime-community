import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import SurveyQuestionNumber from '@/modules/surveys/components/SurveyQuestionNumber/SurveyQuestionNumber';
import { describeSurveyCondition } from '@/modules/surveys/lib/describeSurveyCondition';
import { isSurveyRuleProblem } from '@/modules/surveys/lib/findSurveyProblems';
import type { SurveyProblem } from '@/modules/surveys/lib/findSurveyProblems';
import { getQuestionKind } from '@/modules/surveys/lib/questionKinds';
import type { SurveyAsked, SurveyFollowUp, SurveyQuestion } from '@/modules/surveys/lib/surveyPages';
import { getSurveyQuestionTitle, listSurveyAnswers } from '@/modules/surveys/lib/surveyPages';

// How many answers a closed card shows; with more, one fewer and "nog 9".
const MAX_CHIPS = 4;

// "Ja of nee · verplicht"; a follow-up question is required only when it shows.
const describeKind = (asked: SurveyAsked): string => {
	const { label } = getQuestionKind(asked.kind);

	if (!asked.isRequired) {
		return label;
	}

	return 'showWhen' in asked ? `${label} · verplicht als hij verschijnt` : `${label} · verplicht`;
};

// The answers a closed card shows: every score, or up to four choices, or three and "nog 9".
const listCardAnswers = (question: SurveyQuestion): string[] => {
	if (question.kind === 'open') {
		return [];
	}

	const words = listSurveyAnswers(question).map((answer) => answer.word);

	if (question.kind === 'rating' || words.length <= MAX_CHIPS) {
		return words;
	}

	return [...words.slice(0, MAX_CHIPS - 1), `nog ${words.length - MAX_CHIPS + 1}`];
};

type SurveyCanvasCardContentProps = {
	// The question.
	question: SurveyQuestion;
	// Its number in the survey.
	number: number;
};

// The keys of the questions and follow-up questions that show in red: the one a problem is in, and the one a rule that
// no longer holds looks at.
export const listProblemKeys = (problems: SurveyProblem[]): Set<string | undefined> => new Set(problems.map((problem) => (isSurveyRuleProblem(problem) ? problem.targetKey : problem.questionKey)));

// What a closed question's card shows: its number, title and kind, and its answers.
const SurveyCanvasCardContent = ({
	question,
	number,
}: SurveyCanvasCardContentProps) => {
	const answers = listCardAnswers(question);

	return (
		<>
			<span className="survey-canvas-card-head">
				<SurveyQuestionNumber
					value={number}
					kind={question.kind}
				/>
				<span className="survey-canvas-card-text">
					<span className="body is-small survey-canvas-card-title">{getSurveyQuestionTitle(question)}</span>
					<span className="body is-small survey-canvas-card-kind">{describeKind(question)}</span>
				</span>
			</span>
			{answers.length > 0 && (
				<span className={classNames('survey-canvas-card-answers', question.kind === 'rating' && 'is-scale')}>
					{answers.map((word) => (
						<span
							key={word}
							className="survey-canvas-card-answer"
						>
							{word}
						</span>
					))}
				</span>
			)}
		</>
	);
};

type SurveyCanvasFollowUpContentProps = {
	// The question it hangs under.
	question: SurveyQuestion;
	// The follow-up question.
	followUp: SurveyFollowUp;
};

// What a follow-up question's card shows: when it shows ("Bij 1 of 2"), its title and its kind.
const SurveyCanvasFollowUpContent = ({
	question,
	followUp,
}: SurveyCanvasFollowUpContentProps) => (
	<>
		<span className="survey-canvas-follow-up-when">
			<Icon name="branch" />
			{describeSurveyCondition(question, followUp.showWhen)}
		</span>
		<span className="body is-small survey-canvas-follow-up-title">{getSurveyQuestionTitle(followUp)}</span>
		<span className="body is-small survey-canvas-follow-up-kind">{describeKind(followUp)}</span>
	</>
);

type SurveyCanvasQuestionProps = {
	// The question, with its follow-up questions.
	question: SurveyQuestion;
	// Its number in the survey.
	number: number;
	// The keys of the questions and follow-up questions to show in red.
	problemKeys: Set<string | undefined>;
	// Whether a click opens it.
	canEdit: boolean;
	// Called by a click on the card or on one of its follow-up questions.
	onOpen: () => void;
};

/**
 * A closed question with its follow-up questions hanging under it. With edit access each is a button that opens the
 * question on its card (data-question lets the canvas give it the focus back); otherwise they are only shown.
 */
const SurveyCanvasQuestion = ({
	question,
	number,
	problemKeys,
	canEdit,
	onOpen,
}: SurveyCanvasQuestionProps) => (
	<div className="survey-canvas-question">
		{canEdit && (
			<Interactive
				className={classNames('survey-canvas-card', problemKeys.has(question.key) && 'has-problem')}
				data-colorset="white"
				data-question={question.key}
				onClick={onOpen}
			>
				<SurveyCanvasCardContent
					question={question}
					number={number}
				/>
			</Interactive>
		)}
		{!canEdit && (
			<div
				className={classNames('survey-canvas-card', problemKeys.has(question.key) && 'has-problem')}
				data-colorset="white"
			>
				<SurveyCanvasCardContent
					question={question}
					number={number}
				/>
			</div>
		)}
		{question.followUps.map((followUp) => {
			if (canEdit) {
				return (
					<Interactive
						key={followUp.key}
						className={classNames('survey-canvas-follow-up', problemKeys.has(followUp.key) && 'has-problem')}
						data-colorset="white"
						onClick={onOpen}
					>
						<SurveyCanvasFollowUpContent
							question={question}
							followUp={followUp}
						/>
					</Interactive>
				);
			}

			return (
				<div
					key={followUp.key}
					className={classNames('survey-canvas-follow-up', problemKeys.has(followUp.key) && 'has-problem')}
					data-colorset="white"
				>
					<SurveyCanvasFollowUpContent
						question={question}
						followUp={followUp}
					/>
				</div>
			);
		})}
	</div>
);

export default SurveyCanvasQuestion;
