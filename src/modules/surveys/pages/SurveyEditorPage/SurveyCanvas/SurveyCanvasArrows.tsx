import { classNames } from '@/lib/classNames';
import Tag from '@/materials/basics/Tag/Tag';
import SurveyRuleLabel from '@/modules/surveys/components/SurveyRuleLabel/SurveyRuleLabel';
import type { SurveyPagesChange } from '@/modules/surveys/lib/changeSurveyPages';
import { describeSurveyRuleFrom } from '@/modules/surveys/lib/describeSurveyCondition';
import type { SurveyProblem } from '@/modules/surveys/lib/findSurveyProblems';
import { hasSurveyPageRule } from '@/modules/surveys/lib/surveyPages';
import type { StoredSurveyPage } from '@/modules/surveys/lib/surveyPages';

// How far the line past a skipped page rises above the pages, how round its corners are, the gap an arrow keeps to the
// card it points at, and how long and half as wide an arrow's head is, in pixels of the plane.
const ARC_RISE = 56;

const ARC_RADIUS = 14;

const ARROW_GAP = 4;

const ARROW_HEAD = 5;

// Where a card stands in the row, in pixels of the plane (unchanged by zooming).
type SurveyCanvasBox = {
	left: number;
	top: number;
	width: number;
	height: number;
};

// The cards of the row as measured, by their key ("begin", a page's key, "end"), the size of the row, and the height of
// the arrows between neighbours: the middle of a page's head.
export type SurveyCanvasLayout = {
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

// Where every card of the row stands, read from the page as it is laid out. Zooming moves the row as a whole, so these
// stay the same at any scale. The head's offsetTop counts from its page because .survey-canvas-page is
// position: relative (SurveyCanvas.scss).
export const measureLayout = (row: HTMLElement): SurveyCanvasLayout => {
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

/**
 * The arrows between the cards, in one picture as large as the row, so they move and zoom with it, and their labels on
 * the row at the measured points: a rule's label above the arrow into its page, which opens the rule, and on the line
 * past the page who skips it.
 */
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
						editor={onItemsChange && {
							open: openRuleKey === arrow.rulePage.key,
							onOpenChange: (isOpen) => onOpenRuleChange(isOpen ? arrow.rulePage?.key : undefined),
							onItemsChange,
						}}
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

export default SurveyCanvasArrows;
