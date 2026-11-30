'use client';

import Checkbox from '@/materials/forms/Checkbox/Checkbox';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import TextArea from '@/materials/forms/TextArea/TextArea';
import type { Database } from '@/types/database.types';

// The field for one question of a survey being filled in: round buttons for one choice, boxes for several, the scores
// 1 to 5, or a text box. The page around it shows the question itself and "Vorige" and "Volgende".

type SurveyQuestion = Database['public']['Tables']['survey_questions']['Row'];

// An answer as the page keeps it: an option's place (one choice) or a score, the places of the options (several
// choices), or the text (open). submit_survey_response() takes the same shapes.
export type QuestionAnswer = number | number[] | string;

type QuestionStepProps = {
	// The question on screen.
	question: SurveyQuestion;
	// The answer so far; undefined before anything is picked or typed.
	answer?: QuestionAnswer;
	// Called with the new answer on every change.
	onAnswerChange: (answer: QuestionAnswer) => void;
};

const SCORES = ['1', '2', '3', '4', '5'];

// Whether a question has an answer that counts: an option picked, a score, or text that is more than spaces.
export const isAnswered = (answer: QuestionAnswer | undefined): boolean => {
	if (answer === undefined) {
		return false;
	}

	if (Array.isArray(answer)) {
		return answer.length > 0;
	}

	if (typeof answer === 'string') {
		return answer.trim() !== '';
	}

	return true;
};

// Every field is named by the question's title on the page around it (id survey-fill-question), so a screen reader
// reads the question with the field.
const QuestionStep = ({
	question,
	answer,
	onAnswerChange,
}: QuestionStepProps) => {
	if (question.kind === 'single') {
		return (
			<RadioGroup
				aria-labelledby="survey-fill-question"
				variant="card"
				value={typeof answer === 'number' ? String(answer) : ''}
				onValueChange={(value) => onAnswerChange(Number(value))}
				options={question.options.map((option, place) => ({
					value: String(place),
					label: option,
				}))}
			/>
		);
	}

	if (question.kind === 'multiple') {
		const picked = Array.isArray(answer) ? answer : [];

		return (
			<div
				role="group"
				aria-labelledby="survey-fill-question"
				className="survey-fill-choices"
			>
				{question.options.map((option, place) => (
					<Checkbox
						key={option}
						variant="row"
						label={option}
						checked={picked.includes(place)}
						onCheckedChange={(isOn) => onAnswerChange(isOn
							? [...picked, place]
							: picked.filter((other) => other !== place))}
					/>
				))}
			</div>
		);
	}

	if (question.kind === 'rating') {
		return (
			<RadioGroup
				aria-labelledby="survey-fill-question"
				isHorizontal
				value={typeof answer === 'number' ? String(answer) : ''}
				onValueChange={(value) => onAnswerChange(Number(value))}
				options={SCORES.map((score) => ({
					value: score,
					label: score,
				}))}
			/>
		);
	}

	return (
		<TextArea
			aria-labelledby="survey-fill-question"
			rows={6}
			maxLength={2000}
			value={typeof answer === 'string' ? answer : ''}
			onChange={(change) => onAnswerChange(change.target.value)}
		/>
	);
};

export default QuestionStep;
