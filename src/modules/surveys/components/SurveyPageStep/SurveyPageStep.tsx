import SurveyQuestionStep from '@/modules/surveys/components/SurveyQuestionStep/SurveyQuestionStep';
import { isSurveyConditionMet } from '@/modules/surveys/lib/findShownSurveyPages';
import type { StoredSurveyPage, SurveyAnswer, SurveyAnswers } from '@/modules/surveys/lib/surveyPages';

export type SurveyPageStepProps = {
	// The page on screen, with its questions and their follow-up questions.
	page: StoredSurveyPage;
	// The answers so far, by question key.
	answers: SurveyAnswers;
	// For each question that shuffles its choices, by its key: the places of its items in the order they show, made
	// once per fill-in so the order holds when the member comes back to the page. A question without one shows its items
	// in their own order.
	choiceOrders: Record<string, number[]>;
	// Called with the key of the question that changed and its new answer, or undefined when its answer was cleared.
	onAnswerChange: (questionKey: string, answer: SurveyAnswer | undefined) => void;
};

/**
 * SurveyPageStep is one page of a survey being filled in: its questions under each other on one screen, each with the
 * follow-up questions its answer opens in a tinted box under it. Which page shows, and how far someone is, the page
 * around it decides.
 *
 * A follow-up question shows when its showWhen holds for the answer to the question above it, as the database decides
 * when the answers are sent (`find_shown_survey_pages()`); one that does not show is not required, and the database
 * does not keep its answer.
 */
const SurveyPageStep = ({
	page,
	answers,
	choiceOrders,
	onAnswerChange,
}: SurveyPageStepProps) => (
	<div className="survey-page-step">
		{page.questions.map((question) => (
			<div
				key={question.key}
				className="survey-page-step-question"
			>
				<SurveyQuestionStep
					question={question}
					answer={answers[question.key]}
					choiceOrder={choiceOrders[question.key]}
					onAnswerChange={(answer) => onAnswerChange(question.key, answer)}
				/>
				{question.followUps
					.filter((followUp) => isSurveyConditionMet(answers[question.key], followUp.showWhen))
					.map((followUp) => (
						<div
							key={followUp.key}
							className="survey-page-step-follow-up"
						>
							<SurveyQuestionStep
								question={followUp}
								answer={answers[followUp.key]}
								choiceOrder={choiceOrders[followUp.key]}
								onAnswerChange={(answer) => onAnswerChange(followUp.key, answer)}
							/>
						</div>
					))}
			</div>
		))}
	</div>
);

export default SurveyPageStep;
