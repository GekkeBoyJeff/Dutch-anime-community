// SurveyResultCard is the results of one question of a survey in a card: the first answers of an open question with a
// link to all of them, or the bars of a choice or a rating.

import { buildSurveyAnswersUrl } from '@/lib/surveys/buildSurveyUrls';
import Card from '@/materials/components/Card/Card';
import Quote from '@/materials/dashboard/Quote/Quote';
import QuestionBars from '@/materials/dashboard/surveys/QuestionBars/QuestionBars';
import type { Tables } from '@/types/database.types';

// One question of a survey with its numbers and, for an open question, its first answers.
export type SurveyQuestionResult = {
	// The question, with the survey it is in.
	question: Tables<'survey_questions'>;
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
	const { question, answered, counts, firstAnswers } = result;
	const isOpenQuestion = question.kind === 'open';

	return (
		<Card
			variant="outline"
			title={question.title}
			link={isOpenQuestion && answered > 0
				? {
					value: `Alle ${NUMBER_FORMAT.format(answered)}`,
					url: buildSurveyAnswersUrl(question.survey_id, question.id),
				}
				: undefined}
			className="survey-result-card"
		>
			{isOpenQuestion && firstAnswers.length > 0 && (
				<div className="survey-result-card-quotes">
					{firstAnswers.map((text, place) => (
						<Quote
							key={place}
							text={text}
						/>
					))}
				</div>
			)}
			{isOpenQuestion && firstAnswers.length === 0 && <p className="body is-small">Nog geen antwoorden.</p>}
			{!isOpenQuestion && (
				<QuestionBars
					question={question}
					counts={counts}
					answered={answered}
				/>
			)}
		</Card>
	);
};

export default SurveyResultCard;
