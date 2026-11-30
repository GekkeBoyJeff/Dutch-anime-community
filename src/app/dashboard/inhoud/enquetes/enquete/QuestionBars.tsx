import AnswerBars from '@/materials/dashboard/AnswerBars/AnswerBars';
import type { Database } from '@/types/database.types';

// One question of a survey as AnswerBars: its options in their own order, or the scores 1 to 5, with how many picked
// each. The results page and the pdf both show it.

type SurveyQuestion = Database['public']['Tables']['survey_questions']['Row'];

type QuestionBarsProps = {
	// A choice question or a score.
	question: SurveyQuestion;
	// How many picked each option (or each score from 1 to 5), in order.
	counts: number[];
	// How many answered the question: the 100% of every bar.
	answered: number;
};

// The labels of a score question's bars.
const SCORES = ['1', '2', '3', '4', '5'];

const QuestionBars = ({
	question,
	counts,
	answered,
}: QuestionBarsProps) => {
	const labels = question.kind === 'rating' ? SCORES : question.options;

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

export default QuestionBars;
