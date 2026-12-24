import { useId } from 'react';

import { classNames } from '@/lib/classNames';
import Title from '@/materials/basics/Title/Title';
import CheckboxGroup from '@/materials/forms/CheckboxGroup/CheckboxGroup';
import Combobox from '@/materials/forms/Combobox/Combobox';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import type { RadioGroupOption } from '@/materials/forms/RadioGroup/RadioGroup';
import Select from '@/materials/forms/Select/Select';
import TextArea from '@/materials/forms/TextArea/TextArea';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { SurveyAnswer, SurveyAsked } from '@/modules/surveys/lib/surveyPages';
import { listSurveyAnswers } from '@/modules/surveys/lib/surveyPages';

export type SurveyQuestionStepProps = {
	// The question or follow-up question on screen.
	question: SurveyAsked;
	// The answer so far, in the shape submit_survey_response() takes; undefined before anything is picked or typed.
	answer?: SurveyAnswer;
	// For a question that shuffles its choices: the places of its items in the order they show, which the page keeps for
	// the whole fill-in. Defaults to the order of items. "Iets anders" always comes last.
	choiceOrder?: number[];
	// Called with the new answer on every change, and with undefined when a list's field is cleared.
	onAnswerChange: (answer: SurveyAnswer | undefined) => void;
};

// The longest open answer the database takes when the question sets no length of its own.
const DEFAULT_MAX_LENGTH = 2000;

// The field's props: the question's, the id of the title that names the field (so a screen reader reads the question
// with the field), and the answers it can have in the order they show (listSurveyChoices).
type SurveyAnswerFieldProps = SurveyQuestionStepProps & {
	titleId: string;
	choices: RadioGroupOption[];
};

// Every answer the question can have (listSurveyAnswers) as the fields take it: its place as text, because the groups
// work with text, and its words. The choices stand in their own order, or for a question that shuffles them in the
// order the page made for this fill-in; "Iets anders" is not in that order, so it always comes last. A score's answers
// are its scores.
const listSurveyChoices = (question: SurveyAsked, choiceOrder: number[] | undefined): RadioGroupOption[] => {
	const answers = listSurveyAnswers(question);

	const getTurn = (place: number): number => {
		const turn = choiceOrder ? choiceOrder.indexOf(place) : place;

		return turn === -1 ? answers.length : turn;
	};

	const orderedAnswers = answers.toSorted((first, second) => getTurn(first.place) - getTurn(second.place));

	return orderedAnswers.map((option) => ({
		value: String(option.place),
		label: option.word,
	}));
};

// The place of the chosen choice or score, as text; null before anything is chosen.
const toChosenValue = (answer: SurveyAnswer | undefined): string | null => (typeof answer === 'number' ? String(answer) : null);

// One choice as cards with a round button, or yes or no as two boxes side by side.
const SurveyChoiceField = ({
	question,
	answer,
	onAnswerChange,
	titleId,
	choices,
}: SurveyAnswerFieldProps) => (
	<RadioGroup
		aria-labelledby={titleId}
		variant={question.kind === 'yes_no' ? 'box' : 'card'}
		value={toChosenValue(answer) ?? ''}
		onValueChange={(value) => onAnswerChange(Number(value))}
		items={choices}
	/>
);

// Several choices: cards with a box to tick. Once as many are ticked as may be, the others cannot be ticked until one is
// unticked. The answer is the choices' places, in the order they were ticked.
const SurveyChecksField = ({
	question,
	answer,
	onAnswerChange,
	titleId,
	choices,
}: SurveyAnswerFieldProps) => {
	const picked = Array.isArray(answer) ? answer : [];
	const isFull = question.maxChoices !== undefined && picked.length >= question.maxChoices;

	return (
		<CheckboxGroup
			aria-labelledby={titleId}
			variant="card"
			value={picked.map(String)}
			onValueChange={(places) => onAnswerChange(places.map(Number))}
			items={choices.map((choice) => ({
				value: choice.value,
				label: choice.label,
				disabled: isFull && !picked.includes(Number(choice.value)),
			}))}
		/>
	);
};

// A score: a box for each score from 1 to the question's highest, with the words at the lowest and the highest under
// them.
const SurveyScoreField = ({
	question,
	answer,
	onAnswerChange,
	titleId,
	choices,
}: SurveyAnswerFieldProps) => (
	<div className="survey-question-step-scale">
		<RadioGroup
			aria-labelledby={titleId}
			variant="box"
			value={toChosenValue(answer) ?? ''}
			onValueChange={(value) => onAnswerChange(Number(value))}
			items={choices}
		/>
		{(question.lowLabel || question.highLabel) && (
			<p className="body is-small survey-question-step-ends">
				<span>{question.lowLabel}</span>
				<span>{question.highLabel}</span>
			</p>
		)}
	</div>
);

// A list: a field that narrows the list as you type when the question has a search, else a dropdown, which takes no
// title's id and is named by the title's text. A field cleared of its choice leaves the question unanswered.
const SurveyListField = ({
	question,
	answer,
	onAnswerChange,
	titleId,
	choices,
}: SurveyAnswerFieldProps) => {
	const handleValueChange = (value: string | null) => {
		onAnswerChange(value === null ? undefined : Number(value));
	};

	if (question.hasSearch) {
		return (
			<Combobox
				aria-labelledby={titleId}
				placeholder="Zoek je antwoord"
				value={toChosenValue(answer)}
				onValueChange={handleValueChange}
				items={choices}
			/>
		);
	}

	return (
		<Select
			ariaLabel={question.title}
			placeholder="Kies je antwoord"
			value={toChosenValue(answer)}
			onValueChange={handleValueChange}
			items={choices}
		/>
	);
};

// Open text: a box of several lines for a long answer, else one line, both as long as the question allows.
const SurveyTextField = ({
	question,
	answer,
	onAnswerChange,
	titleId,
}: SurveyAnswerFieldProps) => {
	const text = typeof answer === 'string' ? answer : '';
	const maxLength = question.maxLength ?? DEFAULT_MAX_LENGTH;

	if (question.isLong) {
		return (
			<TextArea
				aria-labelledby={titleId}
				rows={6}
				maxLength={maxLength}
				value={text}
				onChange={(change) => onAnswerChange(change.target.value)}
			/>
		);
	}

	return (
		<TextInput
			aria-labelledby={titleId}
			maxLength={maxLength}
			value={text}
			onChange={(change) => onAnswerChange(change.target.value)}
		/>
	);
};

// The field the question's kind answers with.
const SurveyAnswerField = (props: SurveyAnswerFieldProps) => {
	const { kind } = props.question;

	if (kind === 'single' || kind === 'yes_no') {
		return <SurveyChoiceField {...props} />;
	}

	if (kind === 'multiple') {
		return <SurveyChecksField {...props} />;
	}

	if (kind === 'rating') {
		return <SurveyScoreField {...props} />;
	}

	if (kind === 'list') {
		return <SurveyListField {...props} />;
	}

	return <SurveyTextField {...props} />;
};

/**
 * SurveyQuestionStep is one question of a survey being filled in: its title, and the field its kind answers with:
 * cards to choose one, cards to tick several, two boxes for yes or no, a box per score with the words at the ends,
 * a list (to search in when the question has a search) or a text box. A follow-up question, which opens under an
 * answer, has the small title of the box it opens in. The page around it shows how far someone is and "Vorige" and
 * "Volgende".
 */
const SurveyQuestionStep = ({
	question,
	answer,
	choiceOrder,
	onAnswerChange,
}: SurveyQuestionStepProps) => {
	const titleId = useId();
	// Only a follow-up question has a showWhen: the answer above it that opens it.
	const isFollowUp = 'showWhen' in question;
	const hints = [
		question.isRequired ? undefined : 'Niet verplicht',
		question.kind === 'multiple' && question.maxChoices ? `Kies er hooguit ${question.maxChoices}` : undefined,
	].filter(Boolean);

	return (
		<div className={classNames('survey-question-step', isFollowUp && 'is-follow-up')}>
			<div className="survey-question-step-head">
				<Title
					id={titleId}
					value={question.title}
					size={isFollowUp ? 'caption' : 3}
					element={isFollowUp ? 'h3' : 'h2'}
				/>
				{hints.length > 0 && (
					<p className="body is-small survey-question-step-hint">{hints.join(' · ')}</p>
				)}
			</div>
			<SurveyAnswerField
				question={question}
				answer={answer}
				onAnswerChange={onAnswerChange}
				titleId={titleId}
				choices={listSurveyChoices(question, choiceOrder)}
			/>
		</div>
	);
};

export default SurveyQuestionStep;
