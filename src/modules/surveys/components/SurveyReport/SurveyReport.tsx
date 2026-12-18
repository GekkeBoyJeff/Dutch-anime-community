// SurveyReport is the pdf of a sent survey's results on A4 sheets: a cover with its title, its period, four figures and
// what it was, then page by page each question's card with its follow-up questions, and every open answer at the back.
// It measures what it holds to split it into sheets, so it shows small in "Exporteren" what the pdf will be.

import { useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';

import { getSiteHost, SITE_NAME } from '@/lib/buildSiteUrl';
import { formatShare } from '@/lib/calculatePercent';
import { capitalize } from '@/lib/capitalize';
import { classNames } from '@/lib/classNames';
import { formatCount } from '@/lib/formatCount';
import { formatDate, formatDaysWithMonth } from '@/lib/formatDates';
import { formatList } from '@/lib/formatList';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';
import Stack from '@/materials/basics/Stack/Stack';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import FactList from '@/materials/components/FactList/FactList';
import type { Fact } from '@/materials/components/FactList/FactList';
import PrintHead from '@/materials/dashboard/PrintHead/PrintHead';
import SurveyAnswer from '@/modules/surveys/components/SurveyAnswer/SurveyAnswer';
import type { SurveyAnswerProps } from '@/modules/surveys/components/SurveyAnswer/SurveyAnswer';
import SurveyQuestionNumber from '@/modules/surveys/components/SurveyQuestionNumber/SurveyQuestionNumber';
import SurveyResultCard from '@/modules/surveys/components/SurveyResultCard/SurveyResultCard';
import type { SurveyQuestionResult } from '@/modules/surveys/components/SurveyResultCard/SurveyResultCard';
import SurveyResultPageHead from '@/modules/surveys/components/SurveyResultPageHead/SurveyResultPageHead';
import type { SurveyResultPageItem } from '@/modules/surveys/components/SurveyResults/SurveyResults';
import type { SurveyNumbers } from '@/modules/surveys/data/surveys';
import { describeSurveyCondition } from '@/modules/surveys/lib/describeSurveyCondition';
import { describeSurveyCounts, SURVEY_COUNT_LABELS } from '@/modules/surveys/lib/describeSurveyCounts';
import { describeFillMode, FILL_MODES } from '@/modules/surveys/lib/fillModes';
import { formatAnswerCount } from '@/modules/surveys/lib/formatAnswerCount';
import { SURVEY_AUDIENCE_LABELS } from '@/modules/surveys/lib/surveyAudiences';
import type { StoredSurveyPage, SurveyAsked, SurveyQuestion } from '@/modules/surveys/lib/surveyPages';
import {
	calculateSurveyAverage,
	DEFAULT_SCALE_MAX,
	describeSurveySize,
	formatSurveyAverage,
	getSurveyQuestionTitle,
	listSurveyAnswers,
	numberSurveyQuestions,
} from '@/modules/surveys/lib/surveyPages';
import type { Tables } from '@/types/database.types';

// One open question or open follow-up question with every answer to it, at the back of the pdf.
export type SurveyReportAnswers = {
	asked: SurveyAsked;
	// The question a follow-up question hangs under; none for a question of its own.
	parent?: SurveyQuestion;
	// Every answer, with who gave it and, under a follow-up question that several answers open, the answer that opened
	// it ("Gaf een 2 · Anoniem").
	items: SurveyAnswerProps[];
};

// How many sheets the pdf takes, and how many of those the open answers take, or would take when they are left out.
export type SurveyReportSheetCount = {
	sheets: number;
	answerSheets: number;
};

export type SurveyReportProps = {
	// The sent survey.
	survey: Tables<'surveys'>;
	// Its pages, in order.
	pages: StoredSurveyPage[];
	// Its numbers, for the cover.
	numbers: SurveyNumbers;
	// Its pages with their questions' numbers, as the results load them.
	items: SurveyResultPageItem[];
	// Who the numbers count while they are narrowed by the results' filters ("alleen wie Nee zei op vraag 4"). Defaults
	// to none: everyone who answered.
	filteredText?: string;
	// Whether a cover with the figures comes first.
	hasCover: boolean;
	// Every answer to each open question that has any. Defaults to none.
	answers?: SurveyReportAnswers[];
	// Whether the answers follow the results, on sheets of their own; they are measured either way.
	hasAnswerSheets: boolean;
	// 'paper' at full size, to print through PrintSheet; 'preview' small, each sheet with its number and what is on it,
	// the cover larger. Defaults to 'paper'.
	variant?: 'paper' | 'preview';
	// Called with how many sheets it takes, each time it has measured them. Defaults to none.
	onSheetCountChange?: (count: SurveyReportSheetCount) => void;
};

// No open answers: one list for every render, because the report measures again when the answers it holds change.
const NO_ANSWERS: SurveyReportAnswers[] = [];

// The sheet's place in the head of the hidden sheet that measures: as long as the place of a real sheet, so the head
// takes as many lines there as on the sheets that print.
const MEASURED_PLACE = '00 van 00';

// What a sheet can hold: a page's head, a question's card, the head of an open question's answers, or one answer.
type SurveyReportBlock =
	| { kind: 'page'; key: string; pageName: string; item: SurveyResultPageItem }
	| { kind: 'question'; key: string; pageName: string; result: SurveyQuestionResult }
	| { kind: 'answers'; key: string; group: SurveyReportAnswers }
	| { kind: 'answer'; key: string; answer: SurveyAnswerProps };

// The name of a page in a sheet's caption: its own, or "Pagina 2".
const getPageName = (page: StoredSurveyPage, place: number): string => page.title || `Pagina ${place + 1}`;

// On paper there is nothing to click, so a card shows no "Alle 64", and a long list every choice instead of "Alle 12
// keuzes".
const toPaperResult = (result: SurveyQuestionResult): SurveyQuestionResult => ({
	...result,
	answersUrl: undefined,
	isEveryChoiceShown: true,
	followUps: result.followUps.map((followUp) => ({
		...followUp,
		answersUrl: undefined,
	})),
});

// The results as blocks: each page's head, then a card per question.
const listResultBlocks = (items: SurveyResultPageItem[]): SurveyReportBlock[] => items.flatMap((item) => {
	const pageName = getPageName(item.page, item.place);

	return [
		{
			kind: 'page' as const,
			key: `page-${item.page.key}`,
			pageName,
			item,
		},
		...item.results.map((result) => ({
			kind: 'question' as const,
			key: `question-${result.question.key}`,
			pageName,
			result: toPaperResult(result),
		})),
	];
});

// The open answers as blocks: each question's head, then every answer to it.
const listAnswerBlocks = (answers: SurveyReportAnswers[]): SurveyReportBlock[] => answers.flatMap((group) => [
	{
		kind: 'answers' as const,
		key: `answers-${group.asked.key}`,
		group,
	},
	...group.items.map((answer, place) => ({
		kind: 'answer' as const,
		key: `answer-${group.asked.key}-${place}`,
		answer,
	})),
]);

// The blocks a sheet may never end with: a head goes over to the next sheet with what comes under it.
const isHeadBlock = (block: SurveyReportBlock): boolean => block.kind === 'page' || block.kind === 'answers';

// Splits blocks into sheets, as many in a row as fit in `height`: tops and bottoms are where each block starts and ends
// in one long column, so the space between them counts too. A block taller than a sheet gets one of its own.
const splitIntoSheets = (blocks: SurveyReportBlock[], tops: number[], bottoms: number[], height: number): SurveyReportBlock[][] => {
	const sheets: SurveyReportBlock[][] = [];
	let first = 0;

	for (let index = 1; index < blocks.length; index += 1) {
		if ((bottoms[index] ?? 0) - (tops[first] ?? 0) > height) {
			let next = index;

			while (next - 1 > first && isHeadBlock(blocks[next - 1] as SurveyReportBlock)) {
				next -= 1;
			}

			sheets.push(blocks.slice(first, next));
			first = next;
		}
	}

	if (blocks.length > 0) {
		sheets.push(blocks.slice(first));
	}

	return sheets;
};

// The sheets the results and the answers take, from the column that holds them all once, hidden: each starts on a
// sheet of its own.
const measureSheets = (column: HTMLElement, resultBlocks: SurveyReportBlock[], answerBlocks: SurveyReportBlock[]) => {
	const columnTop = column.getBoundingClientRect().top;
	const rects = [...column.children].map((child) => child.getBoundingClientRect());
	const tops = rects.map((rect) => rect.top - columnTop);
	const bottoms = rects.map((rect) => rect.bottom - columnTop);
	const height = column.getBoundingClientRect().height;
	const resultCount = resultBlocks.length;

	return {
		resultSheets: splitIntoSheets(resultBlocks, tops.slice(0, resultCount), bottoms.slice(0, resultCount), height),
		answerSheets: splitIntoSheets(answerBlocks, tops.slice(resultCount), bottoms.slice(resultCount), height),
	};
};

// The first score and the first question with one choice, whose numbers stand on the cover after the two counts.
const findSurveyReportQuestions = (pages: StoredSurveyPage[]): SurveyQuestion[] => {
	const questions = pages.flatMap((page) => page.questions);
	const score = questions.find((question) => question.kind === 'rating');
	const choice = questions.find((question) => question.kind === 'single');

	return [score, choice].filter((question): question is SurveyQuestion => question !== undefined);
};

// The names of the figures on the cover, in order: the two counts, then the titles of the questions whose numbers
// follow them. "Exporteren" says them beside "Een voorkant met de cijfers".
export const listSurveyReportFigures = (pages: StoredSurveyPage[]): string[] => [
	...Object.values(SURVEY_COUNT_LABELS),
	...findSurveyReportQuestions(pages).map(getSurveyQuestionTitle),
];

// A figure on the cover: its name, the number as written, and the line under it.
type SurveyFigure = {
	label: string;
	value: string;
	context?: string;
};

// One question's figure on the cover: a score's average, or the share of the answer most given to a question with one
// choice, with the next one under it ("zei Ja · 26% Misschien").
const describeQuestionFigure = (question: SurveyQuestion, numbers: SurveyNumbers): SurveyFigure => {
	const counted = numbers.questions.find((entry) => entry.key === question.key);
	const counts = counted?.counts ?? [];
	const answered = counted?.answered ?? 0;

	if (question.kind === 'rating') {
		return {
			label: getSurveyQuestionTitle(question),
			value: formatSurveyAverage(calculateSurveyAverage(question, counts, answered)),
			context: `gemiddeld, van ${question.scaleMax ?? DEFAULT_SCALE_MAX}`,
		};
	}

	const countedAnswers = listSurveyAnswers(question).map((answer, index) => ({
		word: answer.word,
		count: counts[index] ?? 0,
	}));
	const [top, second] = countedAnswers.toSorted((first, next) => next.count - first.count);

	return {
		label: getSurveyQuestionTitle(question),
		value: formatShare(top?.count ?? 0, answered),
		context: second ? `zei ${top?.word} · ${formatShare(second.count, answered)} ${second.word}` : `zei ${top?.word}`,
	};
};

type SurveyReportBlockViewProps = {
	block: SurveyReportBlock;
	pages: StoredSurveyPage[];
};

// One block in a sheet's column.
const SurveyReportBlockView = ({
	block,
	pages,
}: SurveyReportBlockViewProps) => {
	if (block.kind === 'page') {
		return (
			<div className="survey-report-block is-page">
				<SurveyResultPageHead
					item={block.item}
					pages={pages}
				/>
			</div>
		);
	}

	if (block.kind === 'question') {
		return (
			<div className="survey-report-block is-question">
				<SurveyResultCard result={block.result} />
			</div>
		);
	}

	if (block.kind === 'answers') {
		const { asked, parent, items } = block.group;
		const number = numberSurveyQuestions(pages).get(asked.key);

		return (
			<div className="survey-report-block is-answers">
				{number !== undefined && (
					<SurveyQuestionNumber
						value={number}
						kind={asked.kind}
					/>
				)}
				{parent && 'showWhen' in asked && (
					<span className="survey-report-condition">
						<Icon name="branch" />
						{describeSurveyCondition(parent, asked.showWhen)}
					</span>
				)}
				<Title
					text={getSurveyQuestionTitle(asked)}
					size="card"
					element="h3"
				/>
				<span className="survey-report-count">{formatAnswerCount(items.length)}</span>
			</div>
		);
	}

	return (
		<div className="survey-report-block is-answer">
			<SurveyAnswer
				text={block.answer.text}
				caption={block.answer.caption}
			/>
		</div>
	);
};

type SurveyReportFootProps = {
	// The day the pdf is made.
	madeOn: string;
};

// The foot of every sheet: the site and the day the pdf was made.
const SurveyReportFoot = ({ madeOn }: SurveyReportFootProps) => (
	<footer className="survey-report-foot">
		<span>{getSiteHost()}</span>
		<span>{`Gemaakt op ${madeOn}`}</span>
	</footer>
);

type SurveyReportSheetProps = {
	survey: Tables<'surveys'>;
	pages: StoredSurveyPage[];
	blocks: SurveyReportBlock[];
	// "2 van 3", after the survey's title in the head.
	place: string;
	// The day the pdf is made, at its foot.
	madeOn: string;
	// The column of blocks, for the hidden sheet that measures. Defaults to none.
	columnRef?: RefObject<HTMLDivElement | null>;
};

// A sheet after the cover: the top of a printed DAC page with the survey and the sheet's number, the blocks, and the
// foot.
const SurveyReportSheet = ({
	survey,
	pages,
	blocks,
	place,
	madeOn,
	columnRef,
}: SurveyReportSheetProps) => (
	<article
		className="survey-report-sheet"
		data-colorset="white"
	>
		<PrintHead text={`${survey.title} · ${place}`} />
		<div
			ref={columnRef}
			className="survey-report-column"
		>
			{blocks.map((block) => (
				<SurveyReportBlockView
					key={block.key}
					block={block}
					pages={pages}
				/>
			))}
		</div>
		<SurveyReportFoot madeOn={madeOn} />
	</article>
);

// What the survey was, under "Over deze enquête": who got it, when it was open, how many questions it has, how it was
// filled in, and who the numbers count while they are narrowed.
const buildAboutFacts = (survey: Tables<'surveys'>, pages: StoredSurveyPage[], numbers: SurveyNumbers, period: string, filteredText?: string): Fact[] => {
	const facts: Fact[] = [];
	const surveyFillModes = FILL_MODES.filter((fillMode) => survey.fill_modes.includes(fillMode.value));
	const fillModeShares = surveyFillModes.map((fillMode) => `${describeFillMode(fillMode.value)} ${formatShare(numbers.modes[fillMode.value], numbers.responses)}`);

	if (survey.audience) {
		facts.push({
			label: 'Gestuurd naar',
			value: survey.audience_count === null
				? SURVEY_AUDIENCE_LABELS[survey.audience]
				: `${SURVEY_AUDIENCE_LABELS[survey.audience]} · ${formatCount(survey.audience_count)}`,
		});
	}

	facts.push(
		{
			label: 'Open',
			value: period,
		},
		{
			label: 'Vragen',
			value: describeSurveySize(pages),
		},
		{
			label: 'Zo ingevuld',
			value: fillModeShares.join(' · '),
		},
	);

	if (filteredText) {
		facts.push({
			label: 'Filter',
			value: capitalize(filteredText),
		});
	}

	return facts;
};

type SurveyReportCoverProps = {
	survey: Tables<'surveys'>;
	pages: StoredSurveyPage[];
	numbers: SurveyNumbers;
	filteredText?: string;
	madeOn: string;
};

// The cover: the name, "Enquête · resultaten", the title and how many answered in which days, on the secondary colour
// with the mascot; under it the four figures, each its number above its name and a line, what the survey was, and the
// foot.
const SurveyReportCover = ({
	survey,
	pages,
	numbers,
	filteredText,
	madeOn,
}: SurveyReportCoverProps) => {
	const period = survey.sent_at ? formatDaysWithMonth(survey.sent_at, `${survey.closes_on}T12:00:00Z`, 'longWithYear') : '';
	const figures = [
		...describeSurveyCounts(survey, numbers, filteredText).map(({ format, ...count }) => ({
			...count,
			value: format(count.value),
		})),
		...findSurveyReportQuestions(pages).map((question) => describeQuestionFigure(question, numbers)),
	];

	return (
		<article
			className="survey-report-sheet is-cover"
			data-colorset="white"
		>
			<div
				className="survey-report-cover"
				data-colorset="secondary"
			>
				<span className="survey-report-brand">
					<Media
						variant="plain"
						src="/media/dac-logo.svg"
						alt=""
						size={32}
						ratio="1by1"
						isInstant
					/>
					{SITE_NAME}
				</span>
				<Tag value="Enquête · resultaten" />
				<Title
					text={survey.title}
					size={1}
					element="h1"
				/>
				<p className="survey-report-period">{period ? `${formatAnswerCount(numbers.responses)} · ${period}` : formatAnswerCount(numbers.responses)}</p>
				<Media
					variant="plain"
					src="/media/amelia-zwaait.webp"
					alt=""
					size={320}
					ratio="1by1"
					isInstant
				/>
			</div>
			<Columns>
				{figures.map((figure) => (
					<Column
						key={figure.label}
						span={6}
					>
						<p className="survey-report-figure-value">{figure.value}</p>
						<p className="survey-report-figure-label">{figure.label}</p>
						{figure.context && (
							<p className="survey-report-figure-context">{figure.context}</p>
						)}
					</Column>
				))}
			</Columns>
			<Title
				value="Over deze enquête"
				size="caption-caps"
				element="h2"
			/>
			<FactList
				variant="label-column"
				items={buildAboutFacts(survey, pages, numbers, period, filteredText)}
			/>
			<SurveyReportFoot madeOn={madeOn} />
		</article>
	);
};

type SurveyReportThumbnailProps = {
	// "2 · Over jou en De stand".
	caption: string;
	// The cover, drawn larger than the other sheets.
	isCover: boolean;
	children: ReactNode;
};

// A sheet drawn small in the preview, with its number and what is on it under it.
const SurveyReportThumbnail = ({
	caption,
	isCover,
	children,
}: SurveyReportThumbnailProps) => (
	<figure className={classNames('survey-report-thumbnail', isCover && 'is-cover')}>
		<div className="survey-report-frame">{children}</div>
		<figcaption className="survey-report-caption">{caption}</figcaption>
	</figure>
);

// What a sheet holds, for its caption: the pages that start on it, or else the page it goes on with; "Open antwoorden"
// for the answers.
const describeSheet = (blocks: SurveyReportBlock[]): string => {
	const startingPages = blocks.flatMap((block) => (block.kind === 'page' ? [block.pageName] : []));
	const [first] = blocks;

	if (startingPages.length > 0) {
		return formatList(startingPages);
	}

	return first && 'pageName' in first ? first.pageName : 'Open antwoorden';
};

// The sheets in the state are those of the blocks it measured; until it has measured the blocks it holds now (when it
// appears, or when its results or answers change), it draws only the hidden column, and measures it before the screen
// shows anything. In the preview the cover stands large beside the next two sheets, and the rest follow below.
const SurveyReport = ({
	survey,
	pages,
	numbers,
	items,
	filteredText,
	hasCover,
	answers = NO_ANSWERS,
	hasAnswerSheets,
	variant = 'paper',
	onSheetCountChange,
}: SurveyReportProps) => {
	const columnRef = useRef<HTMLDivElement>(null);
	const [measured, setMeasured] = useState<{
		items: SurveyResultPageItem[];
		answers: SurveyReportAnswers[];
		resultSheets: SurveyReportBlock[][];
		answerSheets: SurveyReportBlock[][];
	}>();
	const isMeasured = measured?.items === items && measured.answers === answers;
	const madeOn = formatDate(new Date(), 'dayWithYear');
	const sheets = isMeasured ? [...measured.resultSheets, ...(hasAnswerSheets ? measured.answerSheets : [])] : [];
	const firstNumber = hasCover ? 2 : 1;
	const sheetCount = sheets.length + firstNumber - 1;
	const sheetsBesideCover = hasCover ? sheets.slice(0, 2) : [];
	const sheetsBelow = sheets.slice(sheetsBesideCover.length);

	// Measured in a layout effect, which runs after the hidden column is on the page and before the screen shows it, so
	// the sheets appear at once; the new state renders them in the same moment.
	useLayoutEffect(() => {
		if (isMeasured || !columnRef.current) {
			return;
		}

		setMeasured({
			items,
			answers,
			...measureSheets(columnRef.current, listResultBlocks(items), listAnswerBlocks(answers)),
		});
	}, [isMeasured, items, answers]);

	useLayoutEffect(() => {
		if (isMeasured) {
			onSheetCountChange?.({
				sheets: sheetCount,
				answerSheets: measured.answerSheets.length,
			});
		}
	}, [isMeasured, measured, sheetCount, onSheetCountChange]);

	return (
		<div className={classNames('survey-report', `is-${variant}`)}>
			<div className="survey-report-measure">
				<SurveyReportSheet
					survey={survey}
					pages={pages}
					blocks={[...listResultBlocks(items), ...listAnswerBlocks(answers)]}
					place={MEASURED_PLACE}
					madeOn={madeOn}
					columnRef={columnRef}
				/>
			</div>
			{variant === 'paper' && hasCover && (
				<SurveyReportCover
					survey={survey}
					pages={pages}
					numbers={numbers}
					filteredText={filteredText}
					madeOn={madeOn}
				/>
			)}
			{variant === 'paper' && sheets.map((blocks, index) => (
				<SurveyReportSheet
					key={blocks[0]?.key ?? index}
					survey={survey}
					pages={pages}
					blocks={blocks}
					place={`${index + firstNumber} van ${sheetCount}`}
					madeOn={madeOn}
				/>
			))}
			{variant === 'preview' && (
				<Columns>
					{hasCover && (
						<Column
							span={{
								default: 12,
								desktop: 8,
							}}
						>
							<SurveyReportThumbnail
								caption="1 · Voorkant"
								isCover
							>
								<SurveyReportCover
									survey={survey}
									pages={pages}
									numbers={numbers}
									filteredText={filteredText}
									madeOn={madeOn}
								/>
							</SurveyReportThumbnail>
						</Column>
					)}
					{sheetsBesideCover.length > 0 && (
						<Column
							span={{
								default: 6,
								desktop: 4,
							}}
						>
							<Stack>
								{sheetsBesideCover.map((blocks, index) => (
									<SurveyReportThumbnail
										key={blocks[0]?.key ?? index}
										caption={`${index + firstNumber} · ${describeSheet(blocks)}`}
										isCover={false}
									>
										<SurveyReportSheet
											survey={survey}
											pages={pages}
											blocks={blocks}
											place={`${index + firstNumber} van ${sheetCount}`}
											madeOn={madeOn}
										/>
									</SurveyReportThumbnail>
								))}
							</Stack>
						</Column>
					)}
					{sheetsBelow.map((blocks, index) => {
						const number = index + firstNumber + sheetsBesideCover.length;

						return (
							<Column
								key={blocks[0]?.key ?? index}
								span={{
									default: 6,
									desktop: 4,
								}}
							>
								<SurveyReportThumbnail
									caption={`${number} · ${describeSheet(blocks)}`}
									isCover={false}
								>
									<SurveyReportSheet
										survey={survey}
										pages={pages}
										blocks={blocks}
										place={`${number} van ${sheetCount}`}
										madeOn={madeOn}
									/>
								</SurveyReportThumbnail>
							</Column>
						);
					})}
				</Columns>
			)}
		</div>
	);
};

export default SurveyReport;
