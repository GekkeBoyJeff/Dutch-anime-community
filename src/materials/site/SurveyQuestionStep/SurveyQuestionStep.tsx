// SurveyQuestionStep is one question of a survey being filled in: its title, and the field to answer it with, round
// buttons for one choice, boxes for several, the scores 1 to 5, or a text box. The page around it shows how far
// someone is and "Vorige" and "Volgende".

import { useId } from 'react';

import Title from '@/materials/basics/Title/Title';
import CheckboxGroup from '@/materials/forms/CheckboxGroup/CheckboxGroup';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import TextArea from '@/materials/forms/TextArea/TextArea';
import type { Tables } from '@/types/database.types';

// An answer as the page keeps it: a choice's place (one choice) or a score, the places of the choices (several
// choices), or the text (open). submit_survey_response() takes the same shapes.
export type QuestionAnswer = number | number[] | string;

// Whether a question has an answer that counts: a choice picked, a score, or text that is more than spaces. The page
// lets someone go on past a required question only then.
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

export type SurveyQuestionStepProps = {
	// The question on screen.
	question: Tables<'survey_questions'>;
	// The answer so far; undefined before anything is picked or typed.
	answer?: QuestionAnswer;
	// Called with the new answer on every change.
	onAnswerChange: (answer: QuestionAnswer) => void;
};

const SCORES = ['1', '2', '3', '4', '5'];

// The field's props: the question's, and the id of the title that names the field.
type SurveyAnswerFieldProps = SurveyQuestionStepProps & {
	titleId: string;
};

// The field to answer with, named by the question's title, so a screen reader reads the question with the field.
const SurveyAnswerField = ({
	question,
	answer,
	onAnswerChange,
	titleId,
}: SurveyAnswerFieldProps) => {
	if (question.kind === 'single') {
		return (
			<RadioGroup
				aria-labelledby={titleId}
				variant="card"
				value={typeof answer === 'number' ? String(answer) : ''}
				onValueChange={(value) => onAnswerChange(Number(value))}
				items={question.items.map((choice, place) => ({
					value: String(place),
					label: choice,
				}))}
			/>
		);
	}

	if (question.kind === 'multiple') {
		const picked = Array.isArray(answer) ? answer : [];

		// The group works with strings; the answer stays the choices' places, in the order they were ticked.
		return (
			<CheckboxGroup
				aria-labelledby={titleId}
				variant="row"
				value={picked.map(String)}
				onValueChange={(places) => onAnswerChange(places.map(Number))}
				items={question.items.map((choice, place) => ({
					value: String(place),
					label: choice,
				}))}
			/>
		);
	}

	if (question.kind === 'rating') {
		return (
			<RadioGroup
				aria-labelledby={titleId}
				isHorizontal
				value={typeof answer === 'number' ? String(answer) : ''}
				onValueChange={(value) => onAnswerChange(Number(value))}
				items={SCORES.map((score) => ({
					value: score,
					label: score,
				}))}
			/>
		);
	}

	return (
		<TextArea
			aria-labelledby={titleId}
			rows={6}
			maxLength={2000}
			value={typeof answer === 'string' ? answer : ''}
			onChange={(change) => onAnswerChange(change.target.value)}
		/>
	);
};

const SurveyQuestionStep = ({
	question,
	answer,
	onAnswerChange,
}: SurveyQuestionStepProps) => {
	const titleId = useId();

	return (
		<>
			<Title
				id={titleId}
				value={question.title}
				size={3}
				element="h1"
			/>
			<SurveyAnswerField
				question={question}
				answer={answer}
				onAnswerChange={onAnswerChange}
				titleId={titleId}
			/>
		</>
	);
};

export default SurveyQuestionStep;
