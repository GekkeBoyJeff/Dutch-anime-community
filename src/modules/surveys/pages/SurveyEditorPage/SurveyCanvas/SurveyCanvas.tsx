import { useEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { TransformComponent, TransformWrapper, useControls, useTransformComponent } from 'react-zoom-pan-pinch';
import type { ReactZoomPanPinchContextState } from 'react-zoom-pan-pinch';

import { useMediaQuery } from '@/hooks/useMediaQuery';
import { formatDate } from '@/lib/formatDates';
import Button from '@/materials/basics/Button/Button';
import IconMark from '@/materials/basics/IconMark/IconMark';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import Title from '@/materials/basics/Title/Title';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import Menu from '@/materials/components/Menu/Menu';
import type { SurveyPagesChange } from '@/modules/surveys/lib/changeSurveyPages';
import { addSurveyFollowUp, addSurveyPage, addSurveyQuestion, findSurveyRulesBefore } from '@/modules/surveys/lib/changeSurveyPages';
import { describeFillModes } from '@/modules/surveys/lib/fillModes';
import type { SurveyProblem } from '@/modules/surveys/lib/findSurveyProblems';
import { isSurveyRuleProblem } from '@/modules/surveys/lib/findSurveyProblems';
import { buildKindMenuItems, startFollowUp, startQuestion } from '@/modules/surveys/lib/questionKinds';
import type { StoredSurveyPage, SurveyQuestionKind } from '@/modules/surveys/lib/surveyPages';
import { numberSurveyQuestions } from '@/modules/surveys/lib/surveyPages';
import type { Enums } from '@/types/database.types';

import type { SurveyCanvasLayout } from './SurveyCanvasArrows';
import SurveyCanvasArrows, { measureLayout } from './SurveyCanvasArrows';
import SurveyCanvasPage from './SurveyCanvasPage';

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

// The keys of the questions and follow-up questions that show in red: the one a problem is in, and the one a rule that
// no longer holds looks at.
const listProblemKeys = (problems: SurveyProblem[]): Set<string | undefined> => new Set(problems.map((problem) => (isSurveyRuleProblem(problem) ? problem.targetKey : problem.questionKey)));

// The scale of the plane, for the percentage in the bar. Outside the component, so the package's hook keeps one
// function to compare.
const getScale = ({ state }: ReactZoomPanPinchContextState): number => state.scale;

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
			size={32}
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

/**
 * SurveyCanvas is a survey draft on a plane with dots, from the desktop width up: "Begin", the pages from left to right
 * as columns of question cards with their follow-up questions under them, arrows between them labelled with the rules,
 * and "Bedankt!" at the end. A question opens on its card to be changed, a rule's label opens the rule, and the bar at
 * the bottom adds to the chosen page, zooms and takes changes back. What stops the draft from being sent shows in red:
 * a rule that no longer holds, with its arrows, and a warning at its page.
 *
 * A drag on the plane moves it, the wheel or a pinch zooms it, and a click on the plane or Escape closes the open
 * question. The cards stay where they are: their order is changed in their ⋯ menus. With edit access every card and
 * button can be reached with Tab; for whoever may only read, the cards are only shown.
 */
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
