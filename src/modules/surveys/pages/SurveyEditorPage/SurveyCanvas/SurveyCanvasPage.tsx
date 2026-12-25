import type { KeyboardEvent } from 'react';
import { useEffect, useRef } from 'react';

import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Menu from '@/materials/components/Menu/Menu';
import SurveyPageHead from '@/modules/surveys/components/SurveyPageHead/SurveyPageHead';
import SurveyQuestionFields from '@/modules/surveys/components/SurveyQuestionFields/SurveyQuestionFields';
import SurveyQuestionNumber from '@/modules/surveys/components/SurveyQuestionNumber/SurveyQuestionNumber';
import { buildQuestionMenuItems, changeSurveyQuestion } from '@/modules/surveys/lib/changeSurveyPages';
import type { SurveyPagesChange } from '@/modules/surveys/lib/changeSurveyPages';
import { describeSurveyCondition } from '@/modules/surveys/lib/describeSurveyCondition';
import { buildKindMenuItems, getQuestionKind } from '@/modules/surveys/lib/questionKinds';
import type { StoredSurveyPage, SurveyAsked, SurveyFollowUp, SurveyQuestion, SurveyQuestionKind } from '@/modules/surveys/lib/surveyPages';
import { getSurveyQuestionTitle, listSurveyAnswers } from '@/modules/surveys/lib/surveyPages';

// How many answers a closed card shows; with more, one fewer and "nog 9".
const MAX_CHIPS = 4;

// "Ja of nee · verplicht"; a follow-up question is required only when it shows.
const describeKind = (asked: SurveyAsked): string => {
	const { label } = getQuestionKind(asked.kind);

	if (!asked.isRequired) {
		return label;
	}

	return 'showWhen' in asked ? `${label} · verplicht als hij verschijnt` : `${label} · verplicht`;
};

// The answers a closed card shows: every score, or up to four choices, or three and "nog 9".
const listCardAnswers = (question: SurveyQuestion): string[] => {
	if (question.kind === 'open') {
		return [];
	}

	const words = listSurveyAnswers(question).map((answer) => answer.word);

	if (question.kind === 'rating' || words.length <= MAX_CHIPS) {
		return words;
	}

	return [...words.slice(0, MAX_CHIPS - 1), `nog ${words.length - MAX_CHIPS + 1}`];
};

type SurveyCanvasCardContentProps = {
	// The question.
	question: SurveyQuestion;
	// Its number in the survey.
	number: number;
};

// What a closed question's card shows: its number, title and kind, and its answers.
const SurveyCanvasCardContent = ({
	question,
	number,
}: SurveyCanvasCardContentProps) => {
	const answers = listCardAnswers(question);

	return (
		<>
			<span className="survey-canvas-card-head">
				<SurveyQuestionNumber
					value={number}
					kind={question.kind}
				/>
				<span className="survey-canvas-card-text">
					<span className="body is-small survey-canvas-card-title">{getSurveyQuestionTitle(question)}</span>
					<span className="body is-small survey-canvas-card-kind">{describeKind(question)}</span>
				</span>
			</span>
			{answers.length > 0 && (
				<span className={classNames('survey-canvas-card-answers', question.kind === 'rating' && 'is-scale')}>
					{answers.map((word) => (
						<span
							key={word}
							className="survey-canvas-card-answer"
						>
							{word}
						</span>
					))}
				</span>
			)}
		</>
	);
};

type SurveyCanvasFollowUpContentProps = {
	// The question it hangs under.
	question: SurveyQuestion;
	// The follow-up question.
	followUp: SurveyFollowUp;
};

// What a follow-up question's card shows: when it shows ("Bij 1 of 2"), its title and its kind.
const SurveyCanvasFollowUpContent = ({
	question,
	followUp,
}: SurveyCanvasFollowUpContentProps) => (
	<>
		<span className="survey-canvas-follow-up-when">
			<Icon name="branch" />
			{describeSurveyCondition(question, followUp.showWhen)}
		</span>
		<span className="body is-small survey-canvas-follow-up-title">{getSurveyQuestionTitle(followUp)}</span>
		<span className="body is-small survey-canvas-follow-up-kind">{describeKind(followUp)}</span>
	</>
);

type SurveyCanvasQuestionProps = {
	// The question, with its follow-up questions.
	question: SurveyQuestion;
	// Its number in the survey.
	number: number;
	// The keys of the questions and follow-up questions to show in red.
	problemKeys: Set<string | undefined>;
	// Whether a click opens it.
	canEdit: boolean;
	// Called by a click on the card or on one of its follow-up questions.
	onOpen: () => void;
};

// A closed question with its follow-up questions hanging under it. With edit access each is a button that opens the
// question on its card (data-question lets the canvas give it the focus back); otherwise they are only shown.
const SurveyCanvasQuestion = ({
	question,
	number,
	problemKeys,
	canEdit,
	onOpen,
}: SurveyCanvasQuestionProps) => (
	<div className="survey-canvas-question">
		{canEdit && (
			<Interactive
				className={classNames('survey-canvas-card', problemKeys.has(question.key) && 'has-problem')}
				data-colorset="white"
				data-question={question.key}
				onClick={onOpen}
			>
				<SurveyCanvasCardContent
					question={question}
					number={number}
				/>
			</Interactive>
		)}
		{!canEdit && (
			<div
				className={classNames('survey-canvas-card', problemKeys.has(question.key) && 'has-problem')}
				data-colorset="white"
			>
				<SurveyCanvasCardContent
					question={question}
					number={number}
				/>
			</div>
		)}
		{question.followUps.map((followUp) => {
			if (canEdit) {
				return (
					<Interactive
						key={followUp.key}
						className={classNames('survey-canvas-follow-up', problemKeys.has(followUp.key) && 'has-problem')}
						data-colorset="white"
						onClick={onOpen}
					>
						<SurveyCanvasFollowUpContent
							question={question}
							followUp={followUp}
						/>
					</Interactive>
				);
			}

			return (
				<div
					key={followUp.key}
					className={classNames('survey-canvas-follow-up', problemKeys.has(followUp.key) && 'has-problem')}
					data-colorset="white"
				>
					<SurveyCanvasFollowUpContent
						question={question}
						followUp={followUp}
					/>
				</div>
			);
		})}
	</div>
);

type SurveyCanvasOpenProps = {
	// The question, with its follow-up questions.
	question: SurveyQuestion;
	// Its number in the survey.
	number: number;
	// Every page, for the menu of the question.
	pages: StoredSurveyPage[];
	// Called with every change to the pages.
	onItemsChange: SurveyPagesChange;
	// Called by Escape: closes the question.
	onClose: () => void;
};

// The open question on its card: its title field gets the focus when it opens, and Escape closes it. Escape in one of
// its menus or lists closes only that, because those open outside the card.
const SurveyCanvasOpen = ({
	question,
	number,
	pages,
	onItemsChange,
	onClose,
}: SurveyCanvasOpenProps) => {
	const cardRef = useRef<HTMLDivElement>(null);

	// The plane is not scrolled to the field: it stands where it was clicked.
	useEffect(() => {
		cardRef.current?.querySelector('input')?.focus({ preventScroll: true });
	}, []);

	const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		if (event.key === 'Escape' && event.currentTarget.contains(event.target as Node)) {
			onClose();
		}
	};

	return (
		<div
			ref={cardRef}
			className="survey-canvas-open"
			data-colorset="white"
			onKeyDown={handleKeyDown}
		>
			<SurveyQuestionFields
				question={question}
				number={number}
				menuItems={buildQuestionMenuItems(pages, question.key, onItemsChange)}
				onChange={(change) => onItemsChange((current) => changeSurveyQuestion(current, change.question, change.moved), `${question.key}:${change.field}`)}
			/>
		</div>
	);
};

type SurveyCanvasPageProps = {
	page: StoredSurveyPage;
	// The pages around it, for its menu and for the menus of its questions.
	pages: StoredSurveyPage[];
	// Its place among the pages, from 0.
	place: number;
	// The number of every question in the survey, by its key.
	numbers: Map<string, number>;
	// What stops the survey from being sent on this page, if anything: a warning after its name.
	problem?: string;
	// The keys of the questions and follow-up questions to show in red.
	problemKeys: Set<string | undefined>;
	// Whether "Toevoegen" adds to it: a dark line around it.
	isChosen: boolean;
	// The question open on its card, if it is on this page.
	openKey?: string;
	// Whether its name, its questions and "+ Vraag" can be changed.
	canEdit: boolean;
	// Makes it the page "Toevoegen" adds to.
	onChoose: (pageKey: string) => void;
	// Opens one of its questions on its card.
	onOpen: (questionKey: string, pageKey: string) => void;
	// Closes its open question and gives the focus back to its card.
	onClose: (questionKey: string) => void;
	// Adds a question of a kind at its end ("+ Vraag").
	onAddQuestion: (pageKey: string, kind: SurveyQuestionKind) => void;
	// Opens its rule, once its ⋯ menu gave it one.
	onOpenRule: (pageKey: string) => void;
	// Called with every change to the pages.
	onItemsChange: SurveyPagesChange;
};

/**
 * One page as a column: "Pagina 2" with its name and ⋯, its questions (the open one as fields), and "+ Vraag". A click
 * or a focus in it makes it the page "Toevoegen" adds to; with a question open it is wider, so the fields have room.
 */
const SurveyCanvasPage = ({
	page,
	pages,
	place,
	numbers,
	problem,
	problemKeys,
	isChosen,
	openKey,
	canEdit,
	onChoose,
	onOpen,
	onClose,
	onAddQuestion,
	onOpenRule,
	onItemsChange,
}: SurveyCanvasPageProps) => (
	<section
		className={classNames('survey-canvas-page', isChosen && 'is-chosen', openKey && 'has-open-question')}
		data-key={page.key}
		data-colorset="secondary"
		aria-label={`Pagina ${place + 1}`}
		onClick={() => onChoose(page.key)}
		onFocus={() => onChoose(page.key)}
	>
		<SurveyPageHead
			page={page}
			pages={pages}
			place={place}
			problem={problem}
			onItemsChange={canEdit ? onItemsChange : undefined}
			onOpenRule={onOpenRule}
		/>
		<div className="survey-canvas-page-questions">
			{page.questions.map((question) => {
				const number = numbers.get(question.key) ?? 0;

				if (question.key === openKey) {
					return (
						<SurveyCanvasOpen
							key={question.key}
							question={question}
							number={number}
							pages={pages}
							onItemsChange={onItemsChange}
							onClose={() => onClose(question.key)}
						/>
					);
				}

				return (
					<SurveyCanvasQuestion
						key={question.key}
						question={question}
						number={number}
						problemKeys={problemKeys}
						canEdit={canEdit}
						onOpen={() => onOpen(question.key, page.key)}
					/>
				);
			})}
		</div>
		{canEdit && (
			<Menu
				heading={`Toevoegen aan pagina ${place + 1}`}
				items={buildKindMenuItems((kind) => onAddQuestion(page.key, kind))}
			>
				<Button
					variant="text"
					icon="plus"
					value="Vraag"
				/>
			</Menu>
		)}
	</section>
);

export default SurveyCanvasPage;
