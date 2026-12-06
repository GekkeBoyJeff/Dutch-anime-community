'use client';

import { useEffect, useState } from 'react';

import { BELOW_DESKTOP_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Link from '@/materials/basics/Link/Link';
import Progress from '@/materials/basics/Progress/Progress';
import Title from '@/materials/basics/Title/Title';
import Modal from '@/materials/components/Modal/Modal';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import type { SegmentedControlItem } from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import Field from '@/materials/forms/Field/Field';

import type { PictionaryHint } from './buildHints';
import DrawingCanvas from './DrawingCanvas';
import HintChips from './HintChips';
import HintTile from './HintTile';
import { getDisplayTitle } from './loadAnimeCatalog';
import type { CatalogAnime } from './loadAnimeCatalog';
import { loadWikiPictures } from './loadWikiPictures';
import type { DrawingPlace } from './pictionarySettings';
import type { PictionaryDrawing } from './renderDrawing';
import { addSeconds, formatRoundTime, getElapsedSeconds, getRemainingSeconds } from './savedRound';
import type { PictionaryRound } from './savedRound';

// The round itself: the time left, large, with +30 s for the host, and "Geraden!" to end it. On paper, the hint the
// player draws is large, with real pictures from the anime's wiki and a link to more on Google, and the other two beside
// it to draw as well when nobody guesses; on this screen, the canvas takes the room and the hints sit beside it. The
// hints start hidden, so the audience cannot read them. When the time is up, the host gives extra time or says how it
// ended.

export type RoundDrawingProps = {
	anime: CatalogAnime;
	// The three hints.
	hints: PictionaryHint[];
	// The round, started.
	round: PictionaryRound;
	// The host of the anime's Fandom wiki, for real pictures of the hint drawn now, or null.
	wiki: string | null;
	// The seconds per round from the settings.
	roundSeconds: number;
	// Where the player draws: on paper (the hint large) or on this screen (the canvas).
	drawingPlace: DrawingPlace;
	// The drawing on this screen.
	drawing: PictionaryDrawing;
	onDrawingChange: (drawing: PictionaryDrawing) => void;
	onRoundChange: (round: PictionaryRound) => void;
	// Ends the round, with the seconds it took when it was guessed, or null when it was not.
	onEnd: (guessedAfterSeconds: number | null) => void;
};

// How often the clock is read; more often than once a second, so a second never shows late.
const TICK_MS = 250;
// From this many seconds left, the time turns red.
const HOT_SECONDS = 10;
// The time the "+" button beside the clock adds.
const ADD_SECONDS = 30;

// The extra time the host can give when the time is up; 'none' takes the limit off.
type ExtraTime = '15' | '30' | '60' | 'none';

// Google Images, searched in English: the hint's words without the anime's name give stock photos.
const IMAGE_SEARCH_URL = 'https://www.google.com/search?tbm=isch&q=';

const EXTRA_TIME_ITEMS: SegmentedControlItem<ExtraTime>[] = [
	{
		value: '15',
		label: '+15 s',
	},
	{
		value: '30',
		label: '+30 s',
	},
	{
		value: '60',
		label: '+60 s',
	},
	{
		value: 'none',
		label: 'Geen limiet',
	},
];

type RoundClockProps = {
	round: PictionaryRound;
	roundSeconds: number;
	now: number;
	onAdd: () => void;
};

// The time left, large, with its words and a bar that empties; red in the last seconds. Without a limit it counts up.
const RoundClock = ({
	round,
	roundSeconds,
	now,
	onAdd,
}: RoundClockProps) => {
	const remaining = getRemainingSeconds(round, roundSeconds, now);
	const isHot = !round.hasNoLimit && remaining <= HOT_SECONDS;
	const label = isHot ? `Nog ${remaining} seconden` : 'Teken je hint';

	if (round.hasNoLimit) {
		return (
			<div className="round-drawing-clock">
				<p className="round-drawing-time">
					<span className="round-drawing-seconds">{formatRoundTime(getElapsedSeconds(round, now))}</span>
					<span className="round-drawing-label">Geen limiet</span>
				</p>
			</div>
		);
	}

	return (
		<div className={isHot ? 'round-drawing-clock is-hot' : 'round-drawing-clock'}>
			<p className="round-drawing-time">
				<span className="round-drawing-seconds">{formatRoundTime(remaining)}</span>
				<span className="round-drawing-label">{label}</span>
			</p>
			<Button
				variant="outline"
				size="small"
				value={`${ADD_SECONDS} s`}
				icon="plus"
				iconPosition="start"
				ariaLabel={`${ADD_SECONDS} seconden erbij`}
				onClick={onAdd}
			/>
			<Progress
				value={remaining}
				max={roundSeconds + round.extraSeconds}
				ariaLabel="Tijd over"
			/>
		</div>
	);
};

// What shows in the hint's place when the player draws something they know themselves.
const OwnHint = () => (
	<div className="round-drawing-own">
		<Icon name="edit" />
		<Title
			text="Je tekent iets wat je zelf kent"
			size={3}
			element="p"
		/>
		<p className="body round-drawing-own-text">Lukt het niet? Teken er een hint bij.</p>
	</div>
);

type ExtraHintsProps = {
	hints: PictionaryHint[];
	round: PictionaryRound;
	areHintsShown: boolean;
	// 'extra' beside the hint drawn on paper, 'row' compact beside the canvas.
	variant: 'extra' | 'row';
	onDrawAlso: (hintIndex: number) => void;
};

// The hints beside the one drawn now: "Teken erbij" for one not drawn yet, "Getekend" for one drawn before.
const ExtraHints = ({
	hints,
	round,
	areHintsShown,
	variant,
	onDrawAlso,
}: ExtraHintsProps) => {
	const currentHint = round.drawnHints.at(-1);

	return hints.map((hint, index) => {
		if (index === currentHint) {
			return null;
		}

		const isDrawn = round.drawnHints.includes(index);

		return (
			<HintTile
				key={hint.text}
				hint={areHintsShown ? hint : null}
				number={index + 1}
				variant={variant}
				action={isDrawn ? undefined : {
					value: 'Teken erbij',
					onClick: () => onDrawAlso(index),
				}}
				status={isDrawn ? 'Getekend' : undefined}
			/>
		);
	});
};

type TimeUpDialogProps = {
	open: boolean;
	extraTime: ExtraTime;
	onExtraTimeChange: (extraTime: ExtraTime) => void;
	onDrawMore: () => void;
	onNotGuessed: () => void;
	onGuessed: () => void;
};

// When the time is up: extra time to draw on, or how the round ended. Closing it draws on with the time chosen.
const TimeUpDialog = ({
	open,
	extraTime,
	onExtraTimeChange,
	onDrawMore,
	onNotGuessed,
	onGuessed,
}: TimeUpDialogProps) => (
	<Modal
		open={open}
		title="De tijd is om"
		text="Nog niet geraden? Teken verder met extra tijd. Je kunt er ook een hint bij tekenen."
		confirmLabel="Verder tekenen"
		confirmIcon="edit"
		cancelLabel=""
		className="time-up"
		onConfirm={onDrawMore}
		onOpenChange={(isOpen) => !isOpen && onDrawMore()}
	>
		<Field label="Extra tijd">
			<SegmentedControl<ExtraTime>
				items={EXTRA_TIME_ITEMS}
				value={extraTime}
				ariaLabel="Extra tijd"
				onValueChange={onExtraTimeChange}
			/>
		</Field>
		<div className="time-up-endings">
			<Button
				variant="outline"
				value="Niet geraden"
				onClick={onNotGuessed}
			/>
			<Button
				variant="outline"
				value="Geraden!"
				onClick={onGuessed}
			/>
		</div>
	</Modal>
);

type HintsHeadProps = {
	areHintsShown: boolean;
	onToggle: () => void;
};

// "Je tekent", with the button that hides every hint at once and shows them again.
const HintsHead = ({
	areHintsShown,
	onToggle,
}: HintsHeadProps) => (
	<div className="round-drawing-head">
		<p className="body is-small round-drawing-heading">Je tekent</p>
		<Button
			variant="secondary"
			size="small"
			value={areHintsShown ? 'Verberg' : 'Toon hints'}
			icon={areHintsShown ? 'eye-off' : 'eye'}
			iconPosition="start"
			onClick={onToggle}
		/>
	</div>
);

// What both layouts get from the round.
type RoundLayoutProps = {
	anime: CatalogAnime;
	hints: PictionaryHint[];
	round: PictionaryRound;
	roundSeconds: number;
	now: number;
	// The place of the hint drawn now, or undefined while the player draws something they know themselves.
	currentHint: number | undefined;
	// The hint drawn now, or null while there is none or the hints are hidden.
	visibleHint: PictionaryHint | null;
	areHintsShown: boolean;
	onToggleHints: () => void;
	onAdd: () => void;
	onGuessed: () => void;
	onDrawAlso: (hintIndex: number) => void;
};

type PaperRoundProps = RoundLayoutProps & {
	// The host of the anime's Fandom wiki, for real pictures of the hint drawn now, or null.
	wiki: string | null;
};

type ScreenRoundProps = RoundLayoutProps & {
	drawing: PictionaryDrawing;
	onDrawingChange: (drawing: PictionaryDrawing) => void;
};

// The pictures found on the wiki, with the words they were found for: a picture of the previous hint never shows.
type FoundPictures = {
	search: string;
	urls: string[];
};

// Drawing on paper: the hint drawn now large, with real pictures from the anime's wiki and a link to more on Google, the
// other two beside it.
const PaperRound = ({
	anime,
	hints,
	round,
	roundSeconds,
	now,
	currentHint,
	visibleHint,
	areHintsShown,
	onToggleHints,
	onAdd,
	onGuessed,
	onDrawAlso,
	wiki,
}: PaperRoundProps) => {
	const [found, setFound] = useState<FoundPictures | null>(null);
	const drawnSearch = currentHint === undefined ? undefined : hints[currentHint]?.search;
	const referenceSearch = `${getDisplayTitle(anime)} ${drawnSearch ?? ''}`;
	const pictures = found && found.search === drawnSearch ? found.urls : [];

	// The real pictures of the hint drawn now. Without an answer the drawing stays: a failing wiki or network must not
	// take the hint away.
	useEffect(() => {
		if (!wiki || !drawnSearch) {
			return undefined;
		}

		let isCurrent = true;

		loadWikiPictures(wiki, drawnSearch)
			.then((urls) => isCurrent && setFound({
				search: drawnSearch,
				urls,
			}))
			.catch(() => undefined);

		return () => {
			isCurrent = false;
		};
	}, [wiki, drawnSearch]);

	return (
		<>
			<RoundClock
				round={round}
				roundSeconds={roundSeconds}
				now={now}
				onAdd={onAdd}
			/>
			<HintsHead
				areHintsShown={areHintsShown}
				onToggle={onToggleHints}
			/>
			<Columns>
				<Column
					span={{
						default: 12,
						desktop: 7,
					}}
					className="round-drawing-current"
				>
					{currentHint === undefined ? <OwnHint /> : (
						<HintTile
							hint={visibleHint}
							number={currentHint + 1}
							variant="current"
							isChosen
							pictures={pictures}
						/>
					)}
					{visibleHint && (
						<Link
							value={`Meer referenties: ${referenceSearch}`}
							url={`${IMAGE_SEARCH_URL}${encodeURIComponent(referenceSearch)}`}
							target="_blank"
						/>
					)}
				</Column>
				<Column
					span={{
						default: 12,
						desktop: 5,
					}}
					className="round-drawing-extra"
				>
					<p className="body is-small round-drawing-heading">Niemand raadt het? Teken er een bij</p>
					<ExtraHints
						hints={hints}
						round={round}
						areHintsShown={areHintsShown}
						variant="extra"
						onDrawAlso={onDrawAlso}
					/>
				</Column>
			</Columns>
			<div className="round-drawing-end">
				<p className="body is-small round-drawing-anime">{getDisplayTitle(anime)}</p>
				<Button
					value="Geraden!"
					icon="check"
					iconPosition="start"
					onClick={onGuessed}
				/>
			</div>
		</>
	);
};

// Drawing on this screen: the canvas takes the room. On a desktop the time, the hints as rows and "Geraden!" stand in
// a column beside it; below that width the hints become chips and "Geraden!" moves up beside the time.
const ScreenRound = ({
	hints,
	round,
	roundSeconds,
	now,
	currentHint,
	visibleHint,
	areHintsShown,
	onToggleHints,
	onAdd,
	onGuessed,
	onDrawAlso,
	drawing,
	onDrawingChange,
}: ScreenRoundProps) => {
	// The page renders in the browser only (the dashboard waits for the session), so the width is known at once.
	const isBelowDesktop = useMediaQuery(BELOW_DESKTOP_QUERY);

	return (
		<Columns>
			<Column
				span={{
					default: 12,
					desktop: 4,
				}}
				className="round-drawing-side"
			>
				<div className="round-drawing-top">
					<RoundClock
						round={round}
						roundSeconds={roundSeconds}
						now={now}
						onAdd={onAdd}
					/>
					{isBelowDesktop && (
						<Button
							value="Geraden!"
							icon="check"
							iconPosition="start"
							onClick={onGuessed}
						/>
					)}
				</div>
				{isBelowDesktop ? (
					<div className="round-drawing-chips">
						<HintChips
							hints={hints}
							drawnHints={round.drawnHints}
							isShown={areHintsShown}
							onDrawAlso={onDrawAlso}
						/>
						<Button
							variant="secondary"
							size="small"
							icon={areHintsShown ? 'eye-off' : 'eye'}
							ariaLabel={areHintsShown ? 'Verberg de hints' : 'Toon de hints'}
							onClick={onToggleHints}
						/>
					</div>
				) : (
					<div className="round-drawing-tiles">
						<HintsHead
							areHintsShown={areHintsShown}
							onToggle={onToggleHints}
						/>
						{currentHint === undefined ? <OwnHint /> : (
							<HintTile
								hint={visibleHint}
								number={currentHint + 1}
								variant="row"
								isChosen
							/>
						)}
						<p className="body is-small round-drawing-heading">Niemand raadt het? Teken er een bij</p>
						<ExtraHints
							hints={hints}
							round={round}
							areHintsShown={areHintsShown}
							variant="row"
							onDrawAlso={onDrawAlso}
						/>
						<Button
							value="Geraden!"
							icon="check"
							iconPosition="start"
							isWide
							onClick={onGuessed}
						/>
					</div>
				)}
			</Column>
			<Column
				span={{
					default: 12,
					desktop: 8,
				}}
				className="round-drawing-paper"
			>
				<DrawingCanvas
					drawing={drawing}
					onDrawingChange={onDrawingChange}
				/>
			</Column>
		</Columns>
	);
};

const RoundDrawing = ({
	anime,
	hints,
	round,
	wiki,
	roundSeconds,
	drawingPlace,
	drawing,
	onDrawingChange,
	onRoundChange,
	onEnd,
}: RoundDrawingProps) => {
	const [now, setNow] = useState<number | null>(null);
	// The hints start hidden, so the audience cannot read what is being drawn. The player opens them with "Toon hints".
	const [areHintsShown, setAreHintsShown] = useState(false);
	const [extraTime, setExtraTime] = useState<ExtraTime>('30');
	// Undefined while the player draws something they know themselves.
	const currentHint = round.drawnHints.at(-1);
	const drawnHint = currentHint === undefined ? undefined : hints[currentHint];
	const visibleHint = areHintsShown && drawnHint ? drawnHint : null;
	const isTimeUp = now !== null && !round.hasNoLimit && getRemainingSeconds(round, roundSeconds, now) === 0;

	useEffect(() => {
		const timer = window.setInterval(() => setNow(Date.now()), TICK_MS);

		return () => window.clearInterval(timer);
	}, []);

	const handleAdd = (seconds: number) => onRoundChange(addSeconds(round, roundSeconds, seconds, Date.now()));
	const handleGuessed = () => onEnd(getElapsedSeconds(round, Date.now()));

	const handleDrawMore = () => {
		if (extraTime === 'none') {
			onRoundChange({
				...round,
				hasNoLimit: true,
			});
			return;
		}

		handleAdd(Number(extraTime));
	};

	const layoutProps: RoundLayoutProps = {
		anime,
		hints,
		round,
		roundSeconds,
		now: now ?? round.startedAt ?? 0,
		currentHint,
		visibleHint,
		areHintsShown,
		onToggleHints: () => setAreHintsShown(!areHintsShown),
		onAdd: () => handleAdd(ADD_SECONDS),
		onGuessed: handleGuessed,
		onDrawAlso: (hintIndex) => onRoundChange({
			...round,
			drawnHints: [...round.drawnHints, hintIndex],
		}),
	};

	return (
		<div className={classNames('round-drawing', `is-${drawingPlace}`)}>
			{drawingPlace === 'paper' ? (
				<PaperRound
					{...layoutProps}
					wiki={wiki}
				/>
			) : (
				<ScreenRound
					{...layoutProps}
					drawing={drawing}
					onDrawingChange={onDrawingChange}
				/>
			)}
			<TimeUpDialog
				open={isTimeUp}
				extraTime={extraTime}
				onExtraTimeChange={setExtraTime}
				onDrawMore={handleDrawMore}
				onNotGuessed={() => onEnd(null)}
				onGuessed={handleGuessed}
			/>
		</div>
	);
};

export default RoundDrawing;
