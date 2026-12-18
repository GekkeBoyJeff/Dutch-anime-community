// SurveyRuleLabel is the label of a survey page's rule, which opens the rule in a panel under it: "Bij Ja" on the arrow
// into the page on the canvas, "Alleen bij Ja op vraag 1" above the page in the list on a phone. Once the rule no longer
// holds, the label turns red and the panel first says what is wrong, with "Regel aanpassen" and, when the editor still
// knows how the question was, putting that question back.

import { useState } from 'react';

import type { ButtonProps } from '@/materials/basics/Button/Button';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagTone } from '@/materials/basics/Tag/Tag';
import Popover from '@/materials/components/Popover/Popover';
import SurveyConditionFields from '@/modules/surveys/components/SurveyConditionFields/SurveyConditionFields';
import type { SurveyPagesChange } from '@/modules/surveys/lib/changeSurveyPages';
import { changeSurveyPageRule, findSurveyQuestionHolding, restoreSurveyQuestion } from '@/modules/surveys/lib/changeSurveyPages';
import { describeSurveyRuleFrom } from '@/modules/surveys/lib/describeSurveyCondition';
import type { SurveyProblem } from '@/modules/surveys/lib/findSurveyProblems';
import type { StoredSurveyPage } from '@/modules/surveys/lib/surveyPages';
import { numberSurveyQuestions } from '@/modules/surveys/lib/surveyPages';

export type SurveyRuleLabelProps = {
	// The page whose rule it is; it has one.
	page: StoredSurveyPage;
	// Every page of the survey.
	pages: StoredSurveyPage[];
	// How the label says the rule: 'arrow' on the arrow into the page ("Bij Ja"), 'only' above the page, with the
	// branch before it ("Alleen bij Ja op vraag 1").
	wording: 'arrow' | 'only';
	// What no longer holds in this rule (findSurveyProblems()); empty while it holds.
	problems: SurveyProblem[];
	// The pages as they were when the rule last held, while the editor still has them (findSurveyRulesBefore()): the
	// label then says the rule as it was, and the panel offers to put back the question that broke it. Defaults to none.
	before?: StoredSurveyPage[];
	// Whether its panel is open, in a draft's editor. The parent keeps track, so "Alleen bij een antwoord" in the page's ⋯
	// menu can open it. Defaults to none: the label is only read.
	open?: boolean;
	// Called with whether the panel opens or closes, in a draft's editor. Defaults to none: the label is only read.
	onOpenChange?: (isOpen: boolean) => void;
	// Called with every change, in a draft's editor. Defaults to none: the label is only read, as on a sent survey.
	onItemsChange?: SurveyPagesChange;
};

// The heading and the buttons of the panel: of the rule's fields, or of what is wrong with it.
type SurveyRulePanel = {
	title: string;
	confirmLabel: string;
	onConfirm: () => void;
	action?: ButtonProps;
};

// What a rule that no longer holds does, in full sentences: "Vraag 1 is nu een open vraag, dus … Pagina 2 zou voor
// niemand verschijnen."
const explainProblem = (problem: SurveyProblem): string => (problem.result ? `${problem.text}. ${problem.result}.` : `${problem.text}.`);

// The label is lilac, or red with a warning once the rule no longer holds. A click opens the panel. When the rule holds
// it shows the rule's fields, with "Regel weghalen" and "Klaar"; every change counts at once. When it no longer holds it
// first explains why; "Regel aanpassen" then shows the fields, and "Vraag 1 terugzetten" puts that question back as it
// was the last time the rule held, with every rule's conditions about its answers, and closes the panel.
const SurveyRuleLabel = ({
	page,
	pages,
	wording,
	problems,
	before,
	open,
	onOpenChange,
	onItemsChange,
}: SurveyRuleLabelProps) => {
	const [isEditing, setIsEditing] = useState(false);
	const [problem] = problems;
	const value = describeSurveyRuleFrom(pages, page, wording, before);
	const wordingIcon: IconName | undefined = wording === 'only' ? 'branch' : undefined;
	const tone: TagTone = problem ? 'red' : 'purple';
	const icon: IconName | undefined = problem ? 'warning' : wordingIcon;

	if (!onItemsChange || open === undefined || !onOpenChange) {
		return (
			<Tag
				value={value}
				tone={tone}
				icon={icon}
				isPill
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
				size: 'small',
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
				<Interactive ariaLabel={problem ? `${value}: deze regel klopt niet meer` : `${value}: regel van pagina ${place + 1}`}>
					<Tag
						value={value}
						tone={tone}
						icon={icon}
						isPill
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
					problems={problems}
					onItemsChange={onItemsChange}
				/>
			)}
		</Popover>
	);
};

export default SurveyRuleLabel;
