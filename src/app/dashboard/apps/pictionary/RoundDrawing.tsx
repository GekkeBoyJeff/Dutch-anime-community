'use client';

import { useEffect, useEffectEvent, useState } from 'react';

import { BELOW_DESKTOP_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Progress from '@/materials/basics/Progress/Progress';
import Title from '@/materials/basics/Title/Title';
import Modal from '@/materials/components/Modal/Modal';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import type { SegmentedControlItem } from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import Field from '@/materials/forms/Field/Field';

import type { PictionaryHint } from './buildHints';
import DrawingCanvas from './DrawingCanvas';
import HintChips from './HintChips';
import HintsHead from './HintsHead';
import HintTile from './HintTile';
import { getDisplayTitle } from './loadAnimeCatalog';
import type { CatalogAnime } from './loadAnimeCatalog';
import type { DrawingPlace } from './pictionarySettings';
import type { PictionaryDrawing } from './renderDrawing';
import { addSeconds, formatRoundTime, getElapsedSeconds, getRemainingSeconds } from './savedRound';
import type { PictionaryRound } from './savedRound';
import { useWikiPictures } from './useWikiPictures';

// The round itself: on top, always in view, the time left, large, with +30 s for the host, and "Geraden!" to end it,
// which Enter or a presentation clicker presses too. On paper, the hint the player draws is large, with real pictures
// from the anime's wiki and a link to more on Google, and the other two beside it to draw as well when nobody guesses;
// on this screen, the canvas takes the room and the hints sit beside it, each way with a button to more pictures of the
// hint on Google. The hints start hidden, so the audience cannot
// read them. When the time is up, the host gives extra time or says how it ended.

export type RoundDrawingProps = {
	anime: CatalogAnime;
	// The hints, each with a picture.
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

// The keys that press "Geraden!": Enter on a keyboard, and the "next" button of a presentation clicker, which sends
// PageDown or the right arrow.
const GUESSED_KEYS = ['Enter', 'PageDown', 'ArrowRight'];

// The extra time the host can give when the time is up; 'none' takes the limit off.
type ExtraTime = '15' | '30' | '60' | 'none';

// Google Images, searched in English: the hint's words without the anime's name give stock photos.
const IMAGE_SEARCH_URL = 'https://www.google.com/search?tbm=isch&q=';

// The words of the button that opens more pictures of the hint drawn now.
const IMAGE_SEARCH_LABEL = 'Meer plaatjes op Google';

// Google Images for the hint, with the anime's title in front.
const getImageSearchUrl = (anime: CatalogAnime, hint: PictionaryHint): string => `${IMAGE_SEARCH_URL}${encodeURIComponent(`${getDisplayTitle(anime)} ${hint.search}`)}`;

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

// What both layouts get from the round.
type RoundLayoutProps = {
	anime: CatalogAnime;
	hints: PictionaryHint[];
	round: PictionaryRound;
	// The place of the hint drawn now, or undefined while the player draws something they know themselves.
	currentHint: number | undefined;
	// The hint drawn now, or null while there is none or the hints are hidden.
	visibleHint: PictionaryHint | null;
	areHintsShown: boolean;
	onToggleHints: () => void;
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

// Drawing on paper: the hint drawn now large, with real pictures from the anime's wiki and a link to more on Google, the
// other two beside it.
const PaperRound = ({
	anime,
	hints,
	round,
	currentHint,
	visibleHint,
	areHintsShown,
	onToggleHints,
	onDrawAlso,
	wiki,
}: PaperRoundProps) => {
	const drawnSearch = currentHint === undefined ? undefined : hints[currentHint]?.search;
	// More pictures of the hint drawn now, to browse. Without an answer its own picture stays: a failing wiki or network
	// must not take the hint away.
	const pictures = useWikiPictures(wiki, drawnSearch ?? null) ?? [];

	return (
		<>
			<HintsHead
				value="Je tekent"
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
						<Button
							variant="outline"
							size="small"
							value={IMAGE_SEARCH_LABEL}
							icon="arrow-up-right"
							url={getImageSearchUrl(anime, visibleHint)}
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
			<p className="body is-small round-drawing-anime">{getDisplayTitle(anime)}</p>
		</>
	);
};

// Drawing on this screen: the canvas takes the room. On a desktop the hints stand beside it as rows; below that width
// they become chips above it.
const ScreenRound = ({
	anime,
	hints,
	round,
	currentHint,
	visibleHint,
	areHintsShown,
	onToggleHints,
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
				{isBelowDesktop ? (
					<div className="round-drawing-chips">
						<HintChips
							hints={hints}
							drawnHints={round.drawnHints}
							isShown={areHintsShown}
							onDrawAlso={onDrawAlso}
						/>
						{visibleHint && (
							<Button
								variant="secondary"
								size="small"
								icon="search"
								ariaLabel={IMAGE_SEARCH_LABEL}
								url={getImageSearchUrl(anime, visibleHint)}
								target="_blank"
							/>
						)}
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
							value="Je tekent"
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
						{visibleHint && (
							<Button
								variant="outline"
								size="small"
								value={IMAGE_SEARCH_LABEL}
								icon="arrow-up-right"
								url={getImageSearchUrl(anime, visibleHint)}
								target="_blank"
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

	// The host ends the round without reaching for the screen. Not while the time-up dialog asks how it ended, and not
	// when the key belongs to what has the focus: Enter presses a focused button or link, the arrows move in a field.
	const handleGuessedKey = useEffectEvent((event: KeyboardEvent) => {
		if (isTimeUp || !GUESSED_KEYS.includes(event.key) || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
			return;
		}

		const target = event.target instanceof Element ? event.target : null;
		const ownTarget = event.key === 'Enter' ? 'button, a, input, textarea, select' : 'input, textarea, select';

		if (target?.closest(ownTarget)) {
			return;
		}

		event.preventDefault();
		handleGuessed();
	});

	useEffect(() => {
		const handleKeyDown = (event: KeyboardEvent) => handleGuessedKey(event);

		window.addEventListener('keydown', handleKeyDown);

		return () => window.removeEventListener('keydown', handleKeyDown);
	}, []);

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
		currentHint,
		visibleHint,
		areHintsShown,
		onToggleHints: () => setAreHintsShown(!areHintsShown),
		onDrawAlso: (hintIndex) => onRoundChange({
			...round,
			drawnHints: [...round.drawnHints, hintIndex],
		}),
	};

	return (
		<div className={classNames('round-drawing', `is-${drawingPlace}`)}>
			<div className="round-drawing-top">
				<RoundClock
					round={round}
					roundSeconds={roundSeconds}
					now={now ?? round.startedAt ?? 0}
					onAdd={() => handleAdd(ADD_SECONDS)}
				/>
				<Button
					value="Geraden!"
					icon="check"
					iconPosition="start"
					onClick={handleGuessed}
				/>
			</div>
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
