// SurveyResultCard is the results of one question of a survey in a card: the first answers of an open question with a
// link to all of them, or the bars of a choice or a rating.

import { buildSurveyAnswersUrl } from '@/lib/surveys/buildSurveyUrls';
import type { SurveyQuestion } from '@/lib/surveys/surveyPages';
import Card from '@/materials/components/Card/Card';
import QuoteList from '@/materials/dashboard/QuoteList/QuoteList';
import SurveyQuestionBars from '@/materials/dashboard/surveys/SurveyQuestionBars/SurveyQuestionBars';

// One question of a survey with its numbers and, for an open question, its first answers.
export type SurveyQuestionResult = {
	// The survey the question is in, for the link to all its answers.
	surveyId: number;
	question: SurveyQuestion;
	// How many answered it.
	answered: number;
	// How many picked each choice (or score 1 to 5), in order; empty for an open question.
	counts: number[];
	// The first answers to an open question; empty for any other question.
	firstAnswers: string[];
};

export type SurveyResultCardProps = {
	// The question with its numbers and first answers.
	result: SurveyQuestionResult;
};

// A count with a dot per thousand: "1.204".
const NUMBER_FORMAT = new Intl.NumberFormat('nl-NL');

const SurveyResultCard = ({ result }: SurveyResultCardProps) => {
	const { surveyId, question, answered, counts, firstAnswers } = result;
	const isOpenQuestion = question.kind === 'open';

	return (
		<Card
			variant="outline"
			title={question.title}
			link={isOpenQuestion && answered > 0
				? {
					value: `Alle ${NUMBER_FORMAT.format(answered)}`,
					url: buildSurveyAnswersUrl(surveyId, question.key),
				}
				: undefined}
		>
			{isOpenQuestion && firstAnswers.length > 0 && (
				<QuoteList items={firstAnswers} />
			)}
			{isOpenQuestion && firstAnswers.length === 0 && <p className="body is-small">Nog geen antwoorden.</p>}
			{!isOpenQuestion && (
				<SurveyQuestionBars
					question={question}
					counts={counts}
					answered={answered}
				/>
			)}
		</Card>
	);
};

export default SurveyResultCard;
