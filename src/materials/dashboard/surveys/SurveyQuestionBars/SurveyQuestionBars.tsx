// SurveyQuestionBars is one question of a survey as AnswerBars: its choices in their own order, or the scores 1 to 5,
// with how many picked each. A survey's results, a con's "Enquête" page (both through SurveyResultCard) and the pdf
// show it.

import type { SurveyQuestion } from '@/lib/surveys/surveyPages';
import AnswerBars from '@/materials/dashboard/AnswerBars/AnswerBars';

export type SurveyQuestionBarsProps = {
	// A choice question or a score.
	question: SurveyQuestion;
	// How many picked each choice (or each score from 1 to 5), in order.
	counts: number[];
	// How many answered the question: the 100% of every bar.
	answered: number;
};

// The labels of a score question's bars.
const SCORES = ['1', '2', '3', '4', '5'];

const SurveyQuestionBars = ({
	question,
	counts,
	answered,
}: SurveyQuestionBarsProps) => {
	const labels = question.kind === 'rating' ? SCORES : question.items;

	return (
		<AnswerBars
			total={answered}
			items={labels.map((label, place) => ({
				label,
				count: counts[place] ?? 0,
			}))}
		/>
	);
};

export default SurveyQuestionBars;
