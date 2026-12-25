import { useState } from 'react';

import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Menu from '@/materials/components/Menu/Menu';
import Modal from '@/materials/components/Modal/Modal';
import SurveyPageHead from '@/modules/surveys/components/SurveyPageHead/SurveyPageHead';
import SurveyQuestionFields from '@/modules/surveys/components/SurveyQuestionFields/SurveyQuestionFields';
import SurveyQuestionNumber from '@/modules/surveys/components/SurveyQuestionNumber/SurveyQuestionNumber';
import SurveyRuleLabel from '@/modules/surveys/components/SurveyRuleLabel/SurveyRuleLabel';
import type { SurveyPagesChange } from '@/modules/surveys/lib/changeSurveyPages';
import {
	addSurveyPage,
	addSurveyQuestion,
	buildQuestionMenuItems,
	changeSurveyQuestion,
	findSurveyRulesBefore,
} from '@/modules/surveys/lib/changeSurveyPages';
import { describeSurveyCondition } from '@/modules/surveys/lib/describeSurveyCondition';
import type { SurveyProblem } from '@/modules/surveys/lib/findSurveyProblems';
import { isSurveyRuleProblem } from '@/modules/surveys/lib/findSurveyProblems';
import { buildKindMenuItems, startQuestion } from '@/modules/surveys/lib/questionKinds';
import type { StoredSurveyPage, SurveyQuestion, SurveyQuestionKind } from '@/modules/surveys/lib/surveyPages';
import { getSurveyQuestionTitle, hasSurveyPageRule, numberSurveyQuestions } from '@/modules/surveys/lib/surveyPages';

export type SurveyPageListProps = {
	// The pages, in order.
	items: StoredSurveyPage[];
	// Called with every change, in a draft's editor. Defaults to none: the list is only read, as on a sent survey.
	onItemsChange?: SurveyPagesChange;
	// What stops the draft from being sent (findSurveyProblems()), in its editor: it shows in red at its page. Defaults
	// to none.
	problems?: SurveyProblem[];
	// The pages as they were before each change, oldest first, so a rule that no longer holds is said as it was and its
	// sheet can put back the question that broke it, in a draft's editor.
	earlierItems?: StoredSurveyPage[][];
};

type SurveyPageListRowProps = {
	// The question, with its follow-up questions.
	question: SurveyQuestion;
	// Its number in the survey.
	number: number;
};

// What a row shows: the question's number and title, and under it each follow-up question with when it shows ("Bij 1
// of 2: Wat kan beter?").
const SurveyPageListRow = ({
	question,
	number,
}: SurveyPageListRowProps) => (
	<>
		<span className="survey-page-list-question">
			<SurveyQuestionNumber
				value={number}
				kind={question.kind}
			/>
			<span className="body survey-page-list-title">{getSurveyQuestionTitle(question)}</span>
		</span>
		{question.followUps.map((followUp) => (
			<span
				key={followUp.key}
				className="body is-small survey-page-list-follow-up"
			>
				<Icon name="branch" />
				{`${describeSurveyCondition(question, followUp.showWhen)}: ${getSurveyQuestionTitle(followUp)}`}
			</span>
		))}
	</>
);

/**
 * SurveyPageList is the pages of a survey under each other: each page with its number, its name and the rule that can
 * skip it, and its questions as numbered rows with their follow-up questions in lilac under them. In a draft's editor
 * below the desktop width a row opens its question in a sheet, the rule opens in a sheet of its own, "+ Vraag" and
 * "Pagina" add to it, and what stops the draft from being sent shows in red at its page; on a sent survey's "Vragen"
 * tab it is only read.
 */
const SurveyPageList = ({
	items,
	onItemsChange,
	problems = [],
	earlierItems = [],
}: SurveyPageListProps) => {
	const [openKey, setOpenKey] = useState<string>();
	const [openRuleKey, setOpenRuleKey] = useState<string>();
	const befores = findSurveyRulesBefore(problems, earlierItems);
	const numbers = numberSurveyQuestions(items);
	const openPlace = items.findIndex((page) => page.questions.some((question) => question.key === openKey));
	const openPage = items[openPlace];
	const openQuestion = openPage?.questions.find((question) => question.key === openKey);
	const openNumber = numbers.get(openKey ?? '') ?? 0;
	const lastPage = items.at(-1);

	// A new question opens in the sheet at once. Without pages it comes on a first page of its own.
	const handleAdd = (pageKey: string, kind: SurveyQuestionKind) => {
		const question = startQuestion(kind, crypto.randomUUID());

		onItemsChange?.((current) => addSurveyQuestion(current, pageKey, question));
		setOpenKey(question.key);
	};

	return (
		<div className="survey-page-list">
			{items.map((page, place) => (
				<section
					key={page.key}
					className="survey-page-list-page"
				>
					<SurveyPageHead
						page={page}
						pages={items}
						place={place}
						problem={problems.find((problem) => problem.pageKey === page.key)?.text}
						onItemsChange={onItemsChange}
						onOpenRule={setOpenRuleKey}
					/>
					{hasSurveyPageRule(page) && (
						<SurveyRuleLabel
							page={page}
							pages={items}
							wording="only"
							problems={problems.filter((problem) => isSurveyRuleProblem(problem) && problem.pageKey === page.key)}
							before={befores.get(page.key)}
							editor={onItemsChange && {
								open: openRuleKey === page.key,
								onOpenChange: (isOpen) => setOpenRuleKey(isOpen ? page.key : undefined),
								onItemsChange,
							}}
						/>
					)}
					{page.questions.length > 0 && (
						<ol className="survey-page-list-questions">
							{page.questions.map((question) => (
								<li
									key={question.key}
									className="survey-page-list-item"
								>
									{onItemsChange && (
										<Interactive
											className="survey-page-list-row"
											onClick={() => setOpenKey(question.key)}
										>
											<SurveyPageListRow
												question={question}
												number={numbers.get(question.key) ?? 0}
											/>
										</Interactive>
									)}
									{!onItemsChange && (
										<span className="survey-page-list-row">
											<SurveyPageListRow
												question={question}
												number={numbers.get(question.key) ?? 0}
											/>
										</span>
									)}
								</li>
							))}
						</ol>
					)}
					{onItemsChange && (
						<Menu
							heading={`Toevoegen aan pagina ${place + 1}`}
							items={buildKindMenuItems((kind) => handleAdd(page.key, kind))}
						>
							<Button
								variant="text"
								icon="plus"
								value="Vraag"
							/>
						</Menu>
					)}
				</section>
			))}

			{onItemsChange && (
				<div className="survey-page-list-add">
					<Menu
						heading={`Toevoegen aan pagina ${Math.max(items.length, 1)}`}
						items={buildKindMenuItems((kind) => handleAdd(lastPage?.key ?? crypto.randomUUID(), kind))}
					>
						<Button
							variant="outline"
							icon="plus"
							value="Vraag"
						/>
					</Menu>
					<Button
						variant="outline"
						icon="plus"
						value="Pagina"
						onClick={() => onItemsChange((current) => addSurveyPage(current, undefined, crypto.randomUUID()))}
					/>
				</div>
			)}

			{onItemsChange && (
				<Modal
					open={openQuestion !== undefined}
					title={`Vraag ${openNumber}`}
					text={openPage?.title ? `Pagina ${openPlace + 1} · ${openPage.title}` : `Pagina ${openPlace + 1}`}
					confirmLabel="Klaar"
					cancelLabel=""
					onConfirm={() => setOpenKey(undefined)}
					onClose={() => setOpenKey(undefined)}
				>
					{openQuestion && (
						<SurveyQuestionFields
							question={openQuestion}
							number={openNumber}
							menuItems={buildQuestionMenuItems(items, openQuestion.key, onItemsChange)}
							onChange={(change) => onItemsChange((current) => changeSurveyQuestion(current, change.question, change.moved), `${openQuestion.key}:${change.field}`)}
						/>
					)}
				</Modal>
			)}
		</div>
	);
};

export default SurveyPageList;
