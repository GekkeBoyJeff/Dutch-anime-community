// SurveyConditionFields is the fields of one page's rule in a survey draft: per condition the question on an earlier
// page it looks at, how it looks at the answer and which answers, "+ Nog een voorwaarde", and where everyone goes for
// whom the conditions do not all hold. The label of the rule opens them in its panel, on the canvas and on a phone.

import { classNames } from '@/lib/classNames';
import { changeSurveyPageRule, startSurveyCondition, toggleSurveyAnswer } from '@/lib/surveys/changeSurveyPages';
import type { SurveyPagesChange } from '@/lib/surveys/changeSurveyPages';
import { describeSurveyAnswers, describeSurveyCondition } from '@/lib/surveys/describeSurveyCondition';
import { findSurveyProblems, isSurveyRuleProblem } from '@/lib/surveys/findSurveyProblems';
import { getSurveyQuestionTitle, listSurveyAnswers, numberSurveyQuestions } from '@/lib/surveys/surveyPages';
import type { StoredSurveyPage, SurveyAsked, SurveyCondition, SurveyConditionOperator, SurveyPageRule } from '@/lib/surveys/surveyPages';
import Button from '@/materials/basics/Button/Button';
import Menu from '@/materials/components/Menu/Menu';
import Select from '@/materials/forms/Select/Select';
import type { SelectOptionGroup } from '@/materials/forms/Select/Select';

export type SurveyConditionFieldsProps = {
	// The page whose rule it is. A page without a rule gets one from "Alleen bij een antwoord" in its ⋯ menu first.
	page: StoredSurveyPage;
	// Every page of the survey: the questions before the page, and the pages after it.
	pages: StoredSurveyPage[];
	// Called with every change to the pages.
	onItemsChange: SurveyPagesChange;
};

// The four ways a condition looks at an answer, in the order of the list. An open answer is only filled in or not.
const OPERATORS: { value: SurveyConditionOperator; label: string }[] = [
	{
		value: 'is',
		label: 'is',
	},
	{
		value: 'is_not',
		label: 'is niet',
	},
	{
		value: 'filled',
		label: 'is ingevuld',
	},
	{
		value: 'empty',
		label: 'is niet ingevuld',
	},
];

// "Anders" leads to the end when no page comes after this one.
const END = 'end';

// Whether a condition looks for answers ("is", "is niet") rather than at whether there is one.
const isComparing = (operator: SurveyConditionOperator): boolean => operator === 'is' || operator === 'is_not';

// The questions a condition can look at, each page before this one as a group: "1 · Was je bij de stand van DAC?",
// and under a question its follow-up questions as the list on a phone names them ("Bij 1 of 2: Wat kan beter?").
const listQuestionChoices = (pages: StoredSurveyPage[], place: number): SelectOptionGroup[] => {
	const numbers = numberSurveyQuestions(pages);

	return pages.slice(0, place).map((page, pagePlace) => ({
		label: page.title ? `Pagina ${pagePlace + 1} · ${page.title}` : `Pagina ${pagePlace + 1}`,
		items: page.questions.flatMap((question) => [
			{
				value: question.key,
				label: `${numbers.get(question.key)} · ${getSurveyQuestionTitle(question)}`,
			},
			...question.followUps.map((followUp) => ({
				value: followUp.key,
				label: `${describeSurveyCondition(question, followUp.showWhen)}: ${getSurveyQuestionTitle(followUp)}`,
			})),
		]),
	}));
};

// Every question and follow-up question on the pages before this one, by key.
const findEarlierQuestions = (pages: StoredSurveyPage[], place: number): Map<string, SurveyAsked> => {
	const earlier = new Map<string, SurveyAsked>();

	for (const question of pages.slice(0, place).flatMap((page) => page.questions)) {
		earlier.set(question.key, question);

		for (const followUp of question.followUps) {
			earlier.set(followUp.key, followUp);
		}
	}

	return earlier;
};

// A condition after its question changed: an open question can only be filled in or not; any other keeps "is" or "is
// niet", now at its first answer.
const changeConditionQuestion = (condition: SurveyCondition, target: SurveyAsked): SurveyCondition => {
	const firstAnswer = listSurveyAnswers(target)[0];

	if (target.kind === 'open' && isComparing(condition.operator)) {
		return {
			questionKey: target.key,
			operator: 'filled',
			values: [],
		};
	}

	return {
		questionKey: target.key,
		operator: condition.operator,
		values: isComparing(condition.operator) && firstAnswer ? [firstAnswer.place] : [],
	};
};

// A condition after its operator changed: "is ingevuld" and "is niet ingevuld" look for no answer; "is" and "is niet"
// keep the answers they looked for, or start at the question's first answer.
const changeConditionOperator = (condition: SurveyCondition, operator: SurveyConditionOperator, target: SurveyAsked | undefined): SurveyCondition => {
	const firstAnswer = target && listSurveyAnswers(target)[0];

	if (!isComparing(operator)) {
		return {
			...condition,
			operator,
			values: [],
		};
	}

	if (isComparing(condition.operator)) {
		return {
			...condition,
			operator,
		};
	}

	return {
		...condition,
		operator,
		values: firstAnswer ? [firstAnswer.place] : [],
	};
};

type SurveyConditionRowProps = {
	condition: SurveyCondition;
	// Its place in the rule, from 0.
	place: number;
	// The question it looks at, when that is on an earlier page.
	target?: SurveyAsked;
	// The questions it can look at, as the list shows them and by key.
	questionChoices: SelectOptionGroup[];
	earlierQuestions: Map<string, SurveyAsked>;
	// Whether it no longer fits its question: a red line around it.
	hasProblem: boolean;
	// Whether the rule has more conditions, so this one can go.
	canRemove: boolean;
	onChange: (condition: SurveyCondition) => void;
	onRemove: () => void;
};

// One condition: the question, and under it how it looks at the answer and, for "is" and "is niet", which answers, ticked
// in a menu that stays open.
const SurveyConditionRow = ({
	condition,
	place,
	target,
	questionChoices,
	earlierQuestions,
	hasProblem,
	canRemove,
	onChange,
	onRemove,
}: SurveyConditionRowProps) => (
	<div className={classNames('survey-condition-fields-condition', hasProblem && 'has-problem')}>
		<div className="survey-condition-fields-question">
			<Select
				size="compact"
				ariaLabel={`Vraag van voorwaarde ${place + 1}`}
				placeholder="Kies een vraag"
				items={questionChoices}
				value={target ? condition.questionKey : null}
				onValueChange={(key) => {
					const chosen = earlierQuestions.get(key ?? '');

					if (chosen) {
						onChange(changeConditionQuestion(condition, chosen));
					}
				}}
			/>
			{canRemove && (
				<Button
					variant="text"
					icon="close"
					ariaLabel={`Voorwaarde ${place + 1} weghalen`}
					onClick={onRemove}
				/>
			)}
		</div>
		<div className="survey-condition-fields-test">
			<Select
				size="compact"
				ariaLabel={`Hoe voorwaarde ${place + 1} kijkt`}
				items={OPERATORS.map((operator) => ({
					...operator,
					disabled: target?.kind === 'open' && isComparing(operator.value),
				}))}
				value={condition.operator}
				onValueChange={(operator) => onChange(changeConditionOperator(condition, operator as SurveyConditionOperator, target))}
			/>
			{isComparing(condition.operator) && (
				<Menu
					items={(target ? listSurveyAnswers(target) : []).map((answer) => ({
						label: answer.word,
						checked: condition.values.includes(answer.place),
						onClick: () => onChange({
							...condition,
							values: toggleSurveyAnswer(condition.values, answer.place),
						}),
					}))}
				>
					<Button
						variant="outline"
						size="compact"
						value={(target && describeSurveyAnswers(target, condition.values)) || 'Kies een antwoord'}
						icon="chevron-down"
						iconPosition="end"
					/>
				</Menu>
			)}
		</div>
	</div>
);

// Every change is handed up at once, as the page's whole rule, so the editor saves it and can take it back. A condition
// that no longer fits its question, and "Anders" leading to a page that no longer comes after, show in red.
const SurveyConditionFields = ({
	page,
	pages,
	onItemsChange,
}: SurveyConditionFieldsProps) => {
	const place = pages.findIndex((each) => each.key === page.key);
	const rule: SurveyPageRule = page.rule ?? { conditions: [] };
	const earlierQuestions = findEarlierQuestions(pages, place);
	const questionChoices = listQuestionChoices(pages, place);
	const laterPages = pages.slice(place + 1);
	const problems = findSurveyProblems(pages).filter((problem) => isSurveyRuleProblem(problem) && problem.pageKey === page.key);
	const brokenKeys = new Set(problems.map((problem) => problem.targetKey));
	const isOtherwiseBroken = problems.some((problem) => problem.kind === 'rule-leads-back');
	const newCondition = startSurveyCondition(pages, page.key);

	const handleRuleChange = (changed: SurveyPageRule) => onItemsChange((current) => changeSurveyPageRule(current, page.key, changed));

	// The page right after this one is where everyone goes anyway, so choosing it stores nothing: the rule then keeps
	// leading to the next page when the pages move.
	const handleOtherwiseChange = (pageKey: string | null) => {
		const isNextPage = pageKey === null || pageKey === END || pageKey === laterPages[0]?.key;

		handleRuleChange({
			...rule,
			otherwisePageKey: isNextPage ? undefined : pageKey,
		});
	};

	return (
		<div className="survey-condition-fields">
			{rule.conditions.map((condition, conditionPlace) => (
				<SurveyConditionRow
					key={conditionPlace}
					condition={condition}
					place={conditionPlace}
					target={earlierQuestions.get(condition.questionKey)}
					questionChoices={questionChoices}
					earlierQuestions={earlierQuestions}
					hasProblem={brokenKeys.has(condition.questionKey)}
					canRemove={rule.conditions.length > 1}
					onChange={(changed) => handleRuleChange({
						...rule,
						conditions: rule.conditions.with(conditionPlace, changed),
					})}
					onRemove={() => handleRuleChange({
						...rule,
						conditions: rule.conditions.toSpliced(conditionPlace, 1),
					})}
				/>
			))}
			<Button
				variant="text"
				icon="plus"
				value="Nog een voorwaarde"
				disabled={!newCondition}
				onClick={() => newCondition && handleRuleChange({
					...rule,
					conditions: [...rule.conditions, newCondition],
				})}
			/>
			<div className={classNames('survey-condition-fields-otherwise', isOtherwiseBroken && 'has-problem')}>
				<span className="body is-small">Anders gaan ze naar</span>
				<Select
					size="compact"
					ariaLabel="Anders gaan ze naar"
					placeholder="Kies een pagina"
					items={laterPages.length > 0
						? laterPages.map((later) => ({
							value: later.key,
							label: `Pagina ${pages.indexOf(later) + 1}`,
						}))
						: [{
							value: END,
							label: 'Bedankt!',
						}]}
					value={rule.otherwisePageKey ?? laterPages[0]?.key ?? END}
					disabled={laterPages.length === 0}
					onValueChange={handleOtherwiseChange}
				/>
			</div>
		</div>
	);
};

export default SurveyConditionFields;
