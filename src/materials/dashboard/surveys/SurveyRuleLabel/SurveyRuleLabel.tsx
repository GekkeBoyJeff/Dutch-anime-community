// SurveyRuleLabel is the label of a survey page's rule, which opens the rule in a panel under it: "Bij Ja" on the arrow
// into the page on the canvas, "Alleen bij Ja op vraag 1" above the page in the list on a phone. Once the rule no longer
// holds, the label turns red and the panel first says what is wrong, with "Regel aanpassen" and, when the editor still
// knows how the question was, putting that question back.

import { useState } from 'react';

import { changeSurveyPageRule, findSurveyPagesBefore, findSurveyQuestionHolding, restoreSurveyQuestion } from '@/lib/surveys/changeSurveyPages';
import type { SurveyPagesChange } from '@/lib/surveys/changeSurveyPages';
import { describeSurveyRuleFrom } from '@/lib/surveys/describeSurveyCondition';
import { findSurveyProblems, isSurveyRuleProblem } from '@/lib/surveys/findSurveyProblems';
import type { SurveyProblem } from '@/lib/surveys/findSurveyProblems';
import { numberSurveyQuestions } from '@/lib/surveys/surveyPages';
import type { StoredSurveyPage } from '@/lib/surveys/surveyPages';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Tag from '@/materials/basics/Tag/Tag';
import Popover from '@/materials/components/Popover/Popover';
import type { PopoverAction } from '@/materials/components/Popover/Popover';
import SurveyConditionFields from '@/materials/dashboard/surveys/SurveyConditionFields/SurveyConditionFields';

export type SurveyRuleLabelProps = {
	// The page whose rule it is; it has one.
	page: StoredSurveyPage;
	// Every page of the survey.
	pages: StoredSurveyPage[];
	// How the label says the rule: 'arrow' on the arrow into the page ("Bij Ja"), 'only' above the page, with the
	// branch before it ("Alleen bij Ja op vraag 1").
	wording: 'arrow' | 'only';
	// Whether its panel is open. The parent keeps track, so "Alleen bij een antwoord" in the page's ⋯ menu can open it.
	open: boolean;
	// Called with whether the panel opens or closes.
	onOpenChange: (isOpen: boolean) => void;
	// The pages as they were before each change, oldest first (useEditHistory), to put back the question that broke the
	// rule. Defaults to none: the panel then only offers "Regel aanpassen".
	earlierItems?: StoredSurveyPage[][];
	// Called with every change, in a draft's editor. Defaults to none: the label is only read, as on a sent survey.
	onItemsChange?: SurveyPagesChange;
};

// The heading and the buttons of the panel: of the rule's fields, or of what is wrong with it.
type SurveyRulePanel = {
	title: string;
	confirmLabel: string;
	onConfirm: () => void;
	action?: PopoverAction;
};

// What a rule that no longer holds does, in full sentences: "Vraag 1 is nu een open vraag, dus … Pagina 2 zou voor
// niemand verschijnen."
const explainProblem = (problem: SurveyProblem): string => (problem.result ? `${problem.text}. ${problem.result}.` : `${problem.text}.`);

type SurveyRuleTagProps = {
	// The rule in words.
	value: string;
	// Where the label stands (see SurveyRuleLabelProps).
	wording: SurveyRuleLabelProps['wording'];
	// Whether the rule no longer holds.
	hasProblem: boolean;
};

// The label as a tag: lilac, or red with a warning once the rule no longer holds.
const SurveyRuleTag = ({
	value,
	wording,
	hasProblem,
}: SurveyRuleTagProps) => {
	const wordingIcon: IconName | undefined = wording === 'only' ? 'branch' : undefined;

	return (
		<Tag
			value={value}
			tone={hasProblem ? 'red' : 'purple'}
			icon={hasProblem ? 'warning' : wordingIcon}
			isPill
		/>
	);
};

// A click on the label opens the panel. When the rule holds it shows the rule's fields, with "Regel weghalen" and
// "Klaar"; every change counts at once. When it no longer holds it first explains why; "Regel aanpassen" then shows
// the fields, and "Vraag 1 terugzetten" puts that question back as it was the last time the rule held, with every
// rule's conditions about its answers, and closes the panel.
const SurveyRuleLabel = ({
	page,
	pages,
	wording,
	open,
	onOpenChange,
	earlierItems = [],
	onItemsChange,
}: SurveyRuleLabelProps) => {
	const [isEditing, setIsEditing] = useState(false);
	const problem = findSurveyProblems(pages).find((each) => isSurveyRuleProblem(each) && each.pageKey === page.key);
	const before = problem ? findSurveyPagesBefore(earlierItems, page.key) : undefined;
	const value = describeSurveyRuleFrom(pages, page, wording, before);

	if (!onItemsChange) {
		return (
			<SurveyRuleTag
				value={value}
				wording={wording}
				hasProblem={problem !== undefined}
			/>
		);
	}

	const place = pages.indexOf(page);
	const isFixable = problem?.kind === 'condition-on-open-answer' || problem?.kind === 'condition-answer-missing';
	const question = isFixable && before && problem.targetKey ? findSurveyQuestionHolding(before, problem.targetKey) : undefined;
	const isExplaining = problem !== undefined && !isEditing;

	const handleOpenChange = (isOpen: boolean) => {
		setIsEditing(false);
		onOpenChange(isOpen);
	};

	const handleRestore = () => {
		if (before && question) {
			onItemsChange((current) => restoreSurveyQuestion(current, before, question));
		}

		handleOpenChange(false);
	};

	const handleRemove = () => {
		handleOpenChange(false);
		onItemsChange((current) => changeSurveyPageRule(current, page.key, undefined));
	};

	const editPanel: SurveyRulePanel = {
		title: `Wanneer gaan ze naar pagina ${place + 1}?`,
		confirmLabel: 'Klaar',
		onConfirm: () => handleOpenChange(false),
		action: {
			value: 'Regel weghalen',
			variant: 'text-danger',
			onClick: handleRemove,
		},
	};
	const problemPanel: SurveyRulePanel = question
		? {
			title: 'Deze regel klopt niet meer',
			confirmLabel: `Vraag ${numberSurveyQuestions(pages).get(question.key)} terugzetten`,
			onConfirm: handleRestore,
			action: {
				value: 'Regel aanpassen',
				variant: 'outline',
				onClick: () => setIsEditing(true),
			},
		}
		: {
			title: 'Deze regel klopt niet meer',
			confirmLabel: 'Regel aanpassen',
			onConfirm: () => setIsEditing(true),
		};

	const panel = isExplaining ? problemPanel : editPanel;

	return (
		<Popover
			open={open}
			onOpenChange={handleOpenChange}
			trigger={(
				<Interactive
					ariaLabel={problem ? `${value}: deze regel klopt niet meer` : `${value}: regel van pagina ${place + 1}`}
				>
					<SurveyRuleTag
						value={value}
						wording={wording}
						hasProblem={problem !== undefined}
					/>
				</Interactive>
			)}
			title={panel.title}
			confirmLabel={panel.confirmLabel}
			cancelLabel=""
			action={panel.action}
			onConfirm={panel.onConfirm}
		>
			{isExplaining && (
				<p className="body">{explainProblem(problem)}</p>
			)}
			{!isExplaining && (
				<SurveyConditionFields
					page={page}
					pages={pages}
					onItemsChange={onItemsChange}
				/>
			)}
		</Popover>
	);
};

export default SurveyRuleLabel;
