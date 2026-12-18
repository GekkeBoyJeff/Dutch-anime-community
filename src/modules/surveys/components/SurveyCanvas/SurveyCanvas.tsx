// SurveyCanvas is a survey draft on a plane with dots, from the desktop width up: "Begin", the pages from left to right
// as columns of question cards with their follow-up questions under them, arrows between them labelled with the rules,
// and "Bedankt!" at the end. A question opens on its card to be changed, a rule's label opens the rule, and the bar at
// the bottom adds to the chosen page, zooms and takes changes back. What stops the draft from being sent shows in red:
// a rule that no longer holds, with its arrows, and a warning at its page.

import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { TransformComponent, TransformWrapper, useControls, useTransformComponent } from 'react-zoom-pan-pinch';
import type { ReactZoomPanPinchContextState } from 'react-zoom-pan-pinch';

import { useMediaQuery } from '@/hooks/useMediaQuery';
import { classNames } from '@/lib/classNames';
import { formatDate } from '@/lib/formatDates';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Menu from '@/materials/components/Menu/Menu';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import SurveyPageHead from '@/modules/surveys/components/SurveyPageHead/SurveyPageHead';
import SurveyQuestionFields from '@/modules/surveys/components/SurveyQuestionFields/SurveyQuestionFields';
import SurveyQuestionNumber from '@/modules/surveys/components/SurveyQuestionNumber/SurveyQuestionNumber';
import SurveyRuleLabel from '@/modules/surveys/components/SurveyRuleLabel/SurveyRuleLabel';
import type { SurveyPagesChange } from '@/modules/surveys/lib/changeSurveyPages';
import {
	addSurveyFollowUp,
	addSurveyPage,
	addSurveyQuestion,
	buildQuestionMenuItems,
	changeSurveyQuestion,
	findSurveyRulesBefore,
} from '@/modules/surveys/lib/changeSurveyPages';
import { describeSurveyCondition, describeSurveyRuleFrom } from '@/modules/surveys/lib/describeSurveyCondition';
import { describeFillModes } from '@/modules/surveys/lib/fillModes';
import type { SurveyProblem } from '@/modules/surveys/lib/findSurveyProblems';
import { isSurveyRuleProblem } from '@/modules/surveys/lib/findSurveyProblems';
import { buildKindMenuItems, getQuestionKind, startFollowUp, startQuestion } from '@/modules/surveys/lib/questionKinds';
import type { StoredSurveyPage, SurveyAsked, SurveyFollowUp, SurveyQuestion, SurveyQuestionKind } from '@/modules/surveys/lib/surveyPages';
import { getSurveyQuestionTitle, hasSurveyPageRule, listSurveyAnswers, numberSurveyQuestions } from '@/modules/surveys/lib/surveyPages';
import type { Enums } from '@/types/database.types';

export type SurveyCanvasProps = {
	// The pages of the draft, left to right, as its editor holds them.
	items: StoredSurveyPage[];
	// The ways the survey can be filled in, on "Begin".
	fillModes: Enums<'survey_fill_mode'>[];
	// The last day answers come in (yyyy-mm-dd), on "Begin".
	closesOn: string;
	// Whether the draft can be changed (edit access to "Inhoud"): questions open on their card, and "+ Vraag",
	// "Toevoegen" and the arrows back and forth show. Without it the canvas is only looked at.
	canEdit: boolean;
	// Whether there is a change to take back.
	canUndo: boolean;
	// Whether there is a change to do again.
	canRedo: boolean;
	// Called with every change to the pages.
	onItemsChange: SurveyPagesChange;
	// What stops the draft from being sent (findSurveyProblems()): it shows in red where it is.
	problems: SurveyProblem[];
	// The pages as they were before each change, oldest first, so a rule that no longer holds is said as it was and its
	// panel can put back the question that broke it ("Vraag 1 terugzetten").
	earlierItems: StoredSurveyPage[][];
	// Called by the arrow back, "Ongedaan maken".
	onUndo: () => void;
	// Called by the arrow forth, "Opnieuw".
	onRedo: () => void;
	// Called by "Begin": opens the survey's settings.
	onOpenSettings: () => void;
};

// How far the plane zooms out and in.
const MIN_SCALE = 0.25;
const MAX_SCALE = 1.5;

// What a drag on the plane does not start from: buttons (an editor's cards, the menus) and the open question, so a click
// or a selection there is not taken for moving the plane. The package leaves text fields out by itself.
const PAN_EXCLUDED = ['button', 'survey-canvas-open'];

// How far the line past a skipped page rises above the pages, how round its corners are, the gap an arrow keeps to the
// card it points at, and how long and half as wide an arrow's head is, in pixels of the plane.
const ARC_RISE = 56;
const ARC_RADIUS = 14;
const ARROW_GAP = 4;
const ARROW_HEAD = 5;

// How many answers a closed card shows; with more, one fewer and "nog 9".
const MAX_CHIPS = 4;

// Where a card stands in the row, in pixels of the plane (unchanged by zooming).
type SurveyCanvasBox = {
	left: number;
	top: number;
	width: number;
	height: number;
};

// The cards of the row as measured, by their key ("begin", a page's key, "end"), the size of the row, and the height of
// the arrows between neighbours: the middle of a page's head.
type SurveyCanvasLayout = {
	width: number;
	height: number;
	arrowY: number;
	boxes: Map<string, SurveyCanvasBox>;
};

// One arrow or line on the row: its line and its head as paths, and its label with the point it stands on. An arrow into
// a page with a rule carries that page, whose label opens the rule.
type SurveyCanvasArrow = {
	key: string;
	d: string;
	head: string;
	label?: string;
	rulePage?: StoredSurveyPage;
	labelX: number;
	labelY: number;
};

// The scale of the plane, for the percentage in the bar. Outside the component, so the package's hook keeps one
// function to compare.
const getScale = ({ state }: ReactZoomPanPinchContextState): number => state.scale;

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

// Where every card of the row stands, read from the page as it is laid out. Zooming moves the row as a whole, so these
// stay the same at any scale. The head's offsetTop counts from its page because .survey-canvas-page is
// position: relative (SurveyCanvas.scss).
const measureLayout = (row: HTMLElement): SurveyCanvasLayout => {
	const boxes = new Map<string, SurveyCanvasBox>();
	const cards = row.querySelectorAll<HTMLElement>(':scope > [data-key]');

	for (const card of cards) {
		boxes.set(card.dataset.key ?? '', {
			left: card.offsetLeft,
			top: card.offsetTop,
			width: card.offsetWidth,
			height: card.offsetHeight,
		});
	}

	const firstPage = row.querySelector<HTMLElement>(':scope > [data-key]:not([data-key="begin"], [data-key="end"])');
	const head = firstPage?.querySelector('header');
	const begin = boxes.get('begin');
	let arrowY = begin ? begin.top + begin.height / 2 : 0;

	if (firstPage && head) {
		arrowY = firstPage.offsetTop + head.offsetTop + head.offsetHeight / 2;
	}

	return {
		width: row.scrollWidth,
		height: row.scrollHeight,
		arrowY,
		boxes,
	};
};

type SurveyCanvasBeginProps = {
	// "Anoniem, Discord-naam of ingelogd".
	fillModes: string;
	// "30 november".
	closingDay: string;
	// Whether a click opens the settings.
	canEdit: boolean;
	onOpenSettings: () => void;
};

type SurveyCanvasBeginContentProps = {
	fillModes: string;
	closingDay: string;
};

// What "Begin" shows: how the survey is filled in and when it closes.
const SurveyCanvasBeginContent = ({
	fillModes,
	closingDay,
}: SurveyCanvasBeginContentProps) => (
	<>
		<IconMark
			icon="users"
			size="s"
			shape="square"
		/>
		<Title
			value="Begin"
			size="card"
			element="span"
		/>
		<span className="body is-small survey-canvas-begin-text">{fillModes}</span>
		<span className="body is-small survey-canvas-begin-text">{`Sluit ${closingDay}`}</span>
	</>
);

// "Begin": with edit access a button that opens the settings, otherwise only shown.
const SurveyCanvasBegin = ({
	fillModes,
	closingDay,
	canEdit,
	onOpenSettings,
}: SurveyCanvasBeginProps) => (
	<>
		{canEdit && (
			<Interactive
				className="survey-canvas-begin"
				data-key="begin"
				onClick={onOpenSettings}
			>
				<SurveyCanvasBeginContent
					fillModes={fillModes}
					closingDay={closingDay}
				/>
			</Interactive>
		)}
		{!canEdit && (
			<div
				className="survey-canvas-begin"
				data-key="begin"
			>
				<SurveyCanvasBeginContent
					fillModes={fillModes}
					closingDay={closingDay}
				/>
			</div>
		)}
	</>
);

// "Bedankt!": where every member ends.
const SurveyCanvasEnd = () => (
	<div
		className="survey-canvas-end"
		data-key="end"
	>
		<Media
			variant="plain"
			src="/media/amelia-zwaait.webp"
			alt=""
			size={44}
			ratio="1by1"
		/>
		<Title
			value="Bedankt!"
			size="card"
			element="span"
		/>
		<span className="body is-small survey-canvas-end-text">Resultaten voor de redactie</span>
	</div>
);

type SurveyCanvasCardContentProps = {
	// The question.
	question: SurveyQuestion;
	// Its number in the survey.
	number: number;
};

// The keys of the questions and follow-up questions that show in red: the one a problem is in, and the one a rule that
// no longer holds looks at.
const listProblemKeys = (problems: SurveyProblem[]): Set<string | undefined> => new Set(problems.map((problem) => (isSurveyRuleProblem(problem) ? problem.targetKey : problem.questionKey)));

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

// One page as a column: "Pagina 2" with its name and ⋯, its questions (the open one as fields), and "+ Vraag". A click
// or a focus in it makes it the page "Toevoegen" adds to; with a question open it is wider, so the fields have room.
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

// The keys of the cards in the row, left to right: "begin", every page's, "end".
const listCardKeys = (pages: StoredSurveyPage[]): string[] => ['begin', ...pages.map((page) => page.key), 'end'];

// The arrow from each card to the next, at the height of the pages' heads; the one into a page with a rule carries
// that rule ("Bij Ja"), just above it.
const buildNeighbourArrows = ({ boxes, arrowY }: SurveyCanvasLayout, pages: StoredSurveyPage[]): SurveyCanvasArrow[] => {
	const keys = listCardKeys(pages);

	return keys.slice(1).flatMap((key, index) => {
		const from = boxes.get(keys[index] ?? '');
		const to = boxes.get(key);
		const page = pages[index];

		if (!from || !to) {
			return [];
		}

		const fromX = from.left + from.width;
		const toX = to.left - ARROW_GAP;

		return [
			{
				key,
				d: `M ${fromX} ${arrowY} H ${toX}`,
				head: `M ${toX - ARROW_HEAD} ${arrowY - ARROW_HEAD} L ${toX} ${arrowY} L ${toX - ARROW_HEAD} ${arrowY + ARROW_HEAD}`,
				rulePage: page && hasSurveyPageRule(page) ? page : undefined,
				labelX: (fromX + toX) / 2,
				labelY: arrowY - ARROW_GAP * 2,
			},
		];
	});
};

// Over every page with a rule, the line for whoever skips it: up from the card before it, over the page, and down into
// the card after it or the page its rule leads to (one or more pages on), with who goes that way in the middle. A rule
// that no longer holds is said from `befores`, the version of the pages where it last held, by page key.
const buildSkipLines = ({ boxes }: SurveyCanvasLayout, pages: StoredSurveyPage[], befores: Map<string, StoredSurveyPage[] | undefined>): SurveyCanvasArrow[] => {
	const keys = listCardKeys(pages);

	return pages.flatMap((page, place) => {
		const otherwisePlace = pages.findIndex((other) => other.key === page.rule?.otherwisePageKey);
		// keys[0] is "Begin", so the page at `place` is keys[place + 1], the card before it keys[place] and the card
		// after it keys[place + 2].
		const from = boxes.get(keys[place] ?? '');
		const to = boxes.get((otherwisePlace > place ? keys[otherwisePlace + 1] : keys[place + 2]) ?? '');

		if (!hasSurveyPageRule(page) || !from || !to) {
			return [];
		}

		const fromX = from.left + from.width * 0.75;
		const toX = to.left + to.width * 0.25;
		const toY = to.top - ARROW_GAP;
		const top = Math.min(from.top, to.top) - ARC_RISE;

		return [
			{
				key: page.key,
				d: [
					`M ${fromX} ${from.top}`,
					`V ${top + ARC_RADIUS}`,
					`Q ${fromX} ${top} ${fromX + ARC_RADIUS} ${top}`,
					`H ${toX - ARC_RADIUS}`,
					`Q ${toX} ${top} ${toX} ${top + ARC_RADIUS}`,
					`V ${toY}`,
				].join(' '),
				head: `M ${toX - ARROW_HEAD} ${toY - ARROW_HEAD} L ${toX} ${toY} L ${toX + ARROW_HEAD} ${toY - ARROW_HEAD}`,
				label: describeSurveyRuleFrom(pages, page, 'skip', befores.get(page.key)),
				labelX: (fromX + toX) / 2,
				labelY: top,
			},
		];
	});
};

type SurveyCanvasArrowsProps = {
	// The row as measured.
	layout: SurveyCanvasLayout;
	// The pages, for their rules.
	pages: StoredSurveyPage[];
	// What no longer holds in the pages' rules: their arrows and labels show in red.
	ruleProblems: SurveyProblem[];
	// For every rule that no longer holds, the pages when it last held, by page key (findSurveyRulesBefore()).
	befores: Map<string, StoredSurveyPage[] | undefined>;
	// The key of the page whose rule's panel is open.
	openRuleKey?: string;
	// Opens the panel of a page's rule, or with none closes it.
	onOpenRuleChange: (pageKey: string | undefined) => void;
	// Called with every change to the pages. Without it the labels are only read.
	onItemsChange?: SurveyPagesChange;
};

// The arrows between the cards, in one picture as large as the row, so they move and zoom with it, and their labels on
// the row at the measured points: a rule's label above the arrow into its page, which opens the rule, and on the line
// past the page who skips it.
const SurveyCanvasArrows = ({
	layout,
	pages,
	ruleProblems,
	befores,
	openRuleKey,
	onOpenRuleChange,
	onItemsChange,
}: SurveyCanvasArrowsProps) => {
	const neighbours = buildNeighbourArrows(layout, pages);
	const skips = buildSkipLines(layout, pages, befores);
	const listRuleProblems = (pageKey: string) => ruleProblems.filter((problem) => problem.pageKey === pageKey);
	const isBroken = (pageKey: string | undefined) => ruleProblems.some((problem) => problem.pageKey === pageKey);

	return (
		<>
			<svg
				className="survey-canvas-arrows"
				width={layout.width}
				height={layout.height}
				aria-hidden="true"
			>
				{neighbours.map((arrow) => (
					<g
						key={arrow.key}
						className={classNames('survey-canvas-arrow', arrow.rulePage && 'is-rule', isBroken(arrow.rulePage?.key) && 'has-problem')}
					>
						<path d={arrow.d} />
						<path d={arrow.head} />
					</g>
				))}
				{skips.map((arrow) => (
					<g
						key={arrow.key}
						className={classNames('survey-canvas-arrow', 'is-rule', isBroken(arrow.key) && 'has-problem')}
					>
						<path d={arrow.d} />
						<path d={arrow.head} />
					</g>
				))}
			</svg>
			{neighbours.map((arrow) => arrow.rulePage && (
				<span
					key={arrow.key}
					className="survey-canvas-rule is-above"
					// Placed where the arrow is, which only the measurements know.
					style={{
						insetInlineStart: arrow.labelX,
						insetBlockStart: arrow.labelY,
					}}
				>
					<SurveyRuleLabel
						page={arrow.rulePage}
						pages={pages}
						wording="arrow"
						problems={listRuleProblems(arrow.rulePage.key)}
						before={befores.get(arrow.rulePage.key)}
						open={openRuleKey === arrow.rulePage.key}
						onOpenChange={(isOpen) => onOpenRuleChange(isOpen ? arrow.rulePage?.key : undefined)}
						onItemsChange={onItemsChange}
					/>
				</span>
			))}
			{skips.map((arrow) => (
				<span
					key={arrow.key}
					className="survey-canvas-rule"
					// Placed where the line is, which only the measurements know.
					style={{
						insetInlineStart: arrow.labelX,
						insetBlockStart: arrow.labelY,
					}}
				>
					<Tag
						value={arrow.label ?? ''}
						tone={isBroken(arrow.key) ? 'red' : 'purple'}
						icon={isBroken(arrow.key) ? 'warning' : undefined}
						isPill
					/>
				</span>
			))}
		</>
	);
};

type SurveyCanvasToolbarProps = {
	// "Toevoegen aan pagina 3".
	heading: string;
	// The six kinds, which add a question to the chosen page.
	kindItems: MenuItem[];
	// "Pagina" and "Vervolgvraag".
	moreItems: MenuItem[];
	// Whether "Toevoegen" and the arrows back and forth show.
	canEdit: boolean;
	// Whether there is a change to take back.
	canUndo: boolean;
	// Whether there is a change to do again.
	canRedo: boolean;
	// How long zooming glides, in milliseconds: 0 under "reduce motion". Defaults to the package's own.
	animationTime?: number;
	onUndo: () => void;
	onRedo: () => void;
};

// The bar at the bottom: "Toevoegen", zooming out and in with the zoom in between, fitting every card in view, and the
// arrows back and forth. The package's controls work only inside its wrapper, so this is a part of its own. Undo and
// redo stay without a fill while there is nothing to take back or do again, as on the design (SurveyCanvas.scss).
const SurveyCanvasToolbar = ({
	heading,
	kindItems,
	moreItems,
	canEdit,
	canUndo,
	canRedo,
	animationTime,
	onUndo,
	onRedo,
}: SurveyCanvasToolbarProps) => {
	const { zoomIn, zoomOut, fitToView } = useControls();
	const scale = useTransformComponent(getScale);

	return (
		<div className="survey-canvas-toolbar">
			{canEdit && (
				<Menu
					heading={heading}
					items={kindItems}
					actions={moreItems}
				>
					<Button
						icon="plus"
						value="Toevoegen"
					/>
				</Menu>
			)}
			<span className="survey-canvas-toolbar-group">
				<Button
					variant="text"
					icon="minus"
					ariaLabel="Uitzoomen"
					onClick={() => zoomOut(undefined, animationTime)}
				/>
				<span className="body is-small survey-canvas-toolbar-zoom">{`${Math.round(scale * 100)}%`}</span>
				<Button
					variant="text"
					icon="plus"
					ariaLabel="Inzoomen"
					onClick={() => zoomIn(undefined, animationTime)}
				/>
				<Button
					variant="text"
					icon="expand"
					ariaLabel="Passend"
					onClick={() => fitToView({
						maxScale: 1,
						animationTime,
					})}
				/>
			</span>
			{canEdit && (
				<span className="survey-canvas-toolbar-group">
					<Button
						variant="text"
						icon="undo"
						ariaLabel="Ongedaan maken"
						disabled={!canUndo}
						onClick={onUndo}
					/>
					<Button
						variant="text"
						icon="redo"
						ariaLabel="Opnieuw"
						disabled={!canRedo}
						onClick={onRedo}
					/>
				</span>
			)}
		</div>
	);
};

// Which question is open and which page is chosen, and adding to them from "Toevoegen" and "+ Vraag".
const useSurveyCanvasChoice = (items: StoredSurveyPage[], onItemsChange: SurveyPagesChange) => {
	const [openKey, setOpenKey] = useState<string>();
	const [chosenKey, setChosenKey] = useState<string>();
	// The chosen page, or the last one until a page is chosen (or after the chosen one is taken away).
	const chosenPage = items.find((page) => page.key === chosenKey) ?? items.at(-1);

	const handleOpen = (questionKey: string | undefined, pageKey?: string) => {
		setOpenKey(questionKey);

		if (pageKey) {
			setChosenKey(pageKey);
		}
	};

	const handleAddQuestion = (pageKey: string, kind: SurveyQuestionKind) => {
		const question = startQuestion(kind, crypto.randomUUID());

		onItemsChange((current) => addSurveyQuestion(current, pageKey, question));
		handleOpen(question.key, pageKey);
	};

	// "Vervolgvraag" hangs under the open question when it is on the chosen page, otherwise under its last question.
	const handleAddFollowUp = () => {
		const openQuestion = chosenPage?.questions.find((question) => question.key === openKey);
		const parent = openQuestion ?? chosenPage?.questions.at(-1);

		if (!chosenPage || !parent) {
			return;
		}

		onItemsChange((current) => addSurveyFollowUp(current, parent.key, startFollowUp(parent, crypto.randomUUID())));
		handleOpen(parent.key, chosenPage.key);
	};

	const handleAddPage = () => {
		const pageKey = crypto.randomUUID();

		onItemsChange((current) => addSurveyPage(current, chosenPage?.key, pageKey));
		handleOpen(undefined, pageKey);
	};

	return {
		openKey,
		chosenPage,
		chooseKey: setChosenKey,
		handleOpen,
		handleAddQuestion,
		handleAddFollowUp,
		handleAddPage,
	};
};

// A drag on the plane moves it, the wheel or a pinch zooms it, and a click on the plane or Escape closes the open
// question. The cards stay where they are: their order is changed in their ⋯ menus. With edit access every card and
// button can be reached with Tab; for whoever may only read, the cards are only shown.
const SurveyCanvas = ({
	items,
	fillModes,
	closesOn,
	canEdit,
	canUndo,
	canRedo,
	onItemsChange,
	problems,
	earlierItems,
	onUndo,
	onRedo,
	onOpenSettings,
}: SurveyCanvasProps) => {
	const choice = useSurveyCanvasChoice(items, onItemsChange);
	const [openRuleKey, setOpenRuleKey] = useState<string>();
	const problemKeys = listProblemKeys(problems);
	const befores = findSurveyRulesBefore(problems, earlierItems);
	const rowRef = useRef<HTMLDivElement>(null);
	const [layout, setLayout] = useState<SurveyCanvasLayout>();
	const isMotionReduced = useMediaQuery('(prefers-reduced-motion: reduce)');
	const animationTime = isMotionReduced ? 0 : undefined;
	const numbers = numberSurveyQuestions(items);
	const chosenNumber = choice.chosenPage ? items.indexOf(choice.chosenPage) + 1 : 1;
	// When a page comes or goes, the cards to watch change.
	const pageKeys = items.map((page) => page.key).join(' ');

	// A click on the plane beside the cards closes the open question. A click in a menu of a card reaches here too, as
	// React passes events up through the popup's portal, so only a click inside the plane itself counts.
	const handlePlaneClick = (event: MouseEvent<HTMLDivElement>) => {
		const target = event.target as HTMLElement;

		if (event.currentTarget.contains(target) && !target.closest('[data-key]')) {
			choice.handleOpen(undefined);
		}
	};

	// Escape closes the open question and puts the focus back on its card, which is drawn again in its place first.
	const handleClose = (questionKey: string) => {
		flushSync(() => choice.handleOpen(undefined));
		rowRef.current?.querySelector<HTMLElement>(`[data-question="${CSS.escape(questionKey)}"]`)?.focus({ preventScroll: true });
	};

	// The arrows follow the cards: measured once the row is laid out, and again whenever a card changes size, such as a
	// page whose question opens. ResizeObserver reports every card once when it starts watching.
	useEffect(() => {
		const row = rowRef.current;

		if (!row) {
			return undefined;
		}

		const observer = new ResizeObserver(() => setLayout(measureLayout(row)));

		observer.observe(row);

		for (const card of row.querySelectorAll(':scope > [data-key]')) {
			observer.observe(card);
		}

		return () => observer.disconnect();
	}, [pageKeys]);

	return (
		<div
			className="survey-canvas"
			data-colorset="light"
		>
			<TransformWrapper
				minScale={MIN_SCALE}
				maxScale={MAX_SCALE}
				limitToBounds={false}
				panning={{ excluded: PAN_EXCLUDED }}
				doubleClick={{ disabled: true }}
				velocityAnimation={{ disabled: isMotionReduced }}
				zoomAnimation={{ disabled: isMotionReduced }}
			>
				<TransformComponent
					wrapperClass="survey-canvas-plane"
					contentClass="survey-canvas-content"
					// SurveyCanvas.scss holds what the package's own stylesheet would add, so every style of the dashboard
					// comes from its one list (dashboardStyles.ts).
					disableStyleInjection
					wrapperProps={{ onClick: handlePlaneClick }}
				>
					<div
						ref={rowRef}
						className="survey-canvas-row"
					>
						<SurveyCanvasBegin
							fillModes={describeFillModes(fillModes)}
							closingDay={formatDate(closesOn, 'day')}
							canEdit={canEdit}
							onOpenSettings={onOpenSettings}
						/>
						{items.map((page, place) => (
							<SurveyCanvasPage
								key={page.key}
								page={page}
								pages={items}
								place={place}
								numbers={numbers}
								problem={problems.find((problem) => problem.pageKey === page.key)?.text}
								problemKeys={problemKeys}
								isChosen={page === choice.chosenPage}
								openKey={page.questions.some((question) => question.key === choice.openKey) ? choice.openKey : undefined}
								canEdit={canEdit}
								onChoose={choice.chooseKey}
								onOpen={choice.handleOpen}
								onClose={handleClose}
								onAddQuestion={choice.handleAddQuestion}
								onOpenRule={setOpenRuleKey}
								onItemsChange={onItemsChange}
							/>
						))}
						<SurveyCanvasEnd />
						{layout && (
							<SurveyCanvasArrows
								layout={layout}
								pages={items}
								ruleProblems={problems.filter(isSurveyRuleProblem)}
								befores={befores}
								openRuleKey={openRuleKey}
								onOpenRuleChange={setOpenRuleKey}
								onItemsChange={canEdit ? onItemsChange : undefined}
							/>
						)}
					</div>
				</TransformComponent>
				<SurveyCanvasToolbar
					heading={`Toevoegen aan pagina ${chosenNumber}`}
					kindItems={buildKindMenuItems((kind) => choice.handleAddQuestion(choice.chosenPage?.key ?? crypto.randomUUID(), kind))}
					moreItems={[
						{
							label: 'Pagina',
							icon: 'smartphone',
							description: choice.chosenPage ? `Een nieuw scherm na pagina ${chosenNumber}` : 'Een nieuw scherm',
							onClick: choice.handleAddPage,
						},
						{
							label: 'Vervolgvraag',
							icon: 'branch',
							description: 'Onder een antwoord op deze pagina',
							disabled: !choice.chosenPage || choice.chosenPage.questions.length === 0,
							onClick: choice.handleAddFollowUp,
						},
					]}
					canEdit={canEdit}
					canUndo={canUndo}
					canRedo={canRedo}
					animationTime={animationTime}
					onUndo={onUndo}
					onRedo={onRedo}
				/>
			</TransformWrapper>
		</div>
	);
};

export default SurveyCanvas;
