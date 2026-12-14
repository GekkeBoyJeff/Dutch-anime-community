// RoundDrawing is a round of Anime Pictionary from the first hint to how it ended: the sheet, where the player opens a
// hint and starts the time and then draws on this screen or sees the clock while drawing on paper, and beside it the
// panel with the anime and its hints, which only the drawer sees, with "Geraden!" to end it. On a tablet and a phone
// the panel stands under the sheet; on a phone it holds "Start de tijd", and while the time runs only the hints opened.

import { useState } from 'react';

import type { CatalogAnime } from '@/data/pictionary/animeCatalog';
import type { AnimeHint } from '@/data/pictionary/animeHints';
import { BELOW_DESKTOP_QUERY } from '@/design-system/breakpoints.mjs';
import { useHotkey } from '@/hooks/useHotkey';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { classNames } from '@/lib/classNames';
import { isKeyTaken } from '@/lib/isKeyTaken';
import { getGenreLabels } from '@/lib/pictionary/animeFilters';
import type { DrawingPlace } from '@/lib/pictionary/pictionarySettings';
import { getAnimeFacts, getDisplayTitle } from '@/lib/pictionary/readAnimeCatalog';
import type { PictionaryDrawing } from '@/lib/pictionary/renderDrawing';
import { ADD_SECONDS, ADD_TIME_BUTTON, addSeconds, formatRoundTime, getDrawnTime, getRoundClock } from '@/lib/pictionary/savedRound';
import type { PictionaryRound, RoundDrawnTime } from '@/lib/pictionary/savedRound';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Modal from '@/materials/components/Modal/Modal';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import DrawingCanvas from '@/materials/dashboard/pictionary/DrawingCanvas/DrawingCanvas';
import HintRow from '@/materials/dashboard/pictionary/HintRow/HintRow';
import RoundClock from '@/materials/dashboard/pictionary/RoundClock/RoundClock';

export type RoundDrawingProps = {
	// The anime the player draws.
	anime: CatalogAnime;
	// Its hints, each a kind and its words: one to three.
	hints: AnimeHint[];
	// The round: the hints opened, and whether its time runs.
	round: PictionaryRound;
	// The seconds per round from the settings.
	roundSeconds: number;
	// The time the clock is read at, in milliseconds as Date.now() gives it; the page reads it again four times a
	// second while the time runs, for the clock in the bar and the one on paper alike.
	now: number;
	// Where the player draws: on paper (the sheet shows the clock) or on this screen (the canvas).
	drawingPlace: DrawingPlace;
	// The drawing on this screen.
	drawing: PictionaryDrawing;
	// Called with the drawing after every change on the canvas.
	onDrawingChange: (drawing: PictionaryDrawing) => void;
	// Called with the changed round: a hint opened, time added, or the limit taken off.
	onRoundChange: (round: PictionaryRound) => void;
	// Starts the time ("Start de tijd"), with the hint the player opened.
	onStart: () => void;
	// Puts the anime back in the stack and takes the next card ("Andere anime"), before the time starts.
	onSkip: () => void;
	// Ends the round: whether it was guessed, and how long it was drawn (getDrawnTime), which for a guess is how long it
	// took.
	onEnd: (isGuessed: boolean, drawnTime: RoundDrawnTime) => void;
};

// The keys that press "Geraden!": Enter on a keyboard, and the "next" button of a presentation clicker, which sends
// PageDown or the right arrow.
const GUESSED_KEYS = ['enter', 'pagedown', 'arrowright'];

// The width the cover is drawn at, beside the anime's title.
const COVER_SIZE = 88;

// The word beside an open hint: the first one opened is the one the player draws, the others are drawn as well.
const getHintTag = (round: PictionaryRound, hintIndex: number): string => (round.drawnHints[0] === hintIndex ? 'Je tekent' : 'Erbij');

// What the sheet says under the hint before the time starts: where the hints are, which stand right of the sheet on a
// desktop and under it below that, or that the time runs at once.
const getStartText = (isHintOpen: boolean, isBelowDesktop: boolean): string => {
	if (!isHintOpen) {
		return `Kies ${isBelowDesktop ? 'hieronder' : 'rechts'} wat je tekent. Het publiek ziet de hints nooit.`;
	}

	return 'Klaar bij het tekenvel? De tijd loopt meteen, ook op het publieksscherm.';
};

type RoundStartProps = {
	// The hint the player opened, or undefined while every hint is closed.
	hint: AnimeHint | undefined;
	// What it says under the hint (getStartText).
	text: string;
	// Starts the time.
	onStart: () => void;
};

// The sheet before the time starts: "Open een hint", or the hint opened, large, with "Start de tijd", which waits for a
// hint. On a phone that button is in the panel instead.
const RoundStart = ({
	hint,
	text,
	onStart,
}: RoundStartProps) => (
	<div className="round-drawing-start">
		<span className={classNames('round-drawing-start-icon', hint && 'is-open')}>
			<Icon name={hint ? 'edit' : 'eye'} />
		</span>
		<Title
			text={hint ? hint.text : 'Open een hint'}
			size={3}
			element="p"
		/>
		<p className="body round-drawing-start-text">{text}</p>
		<Button
			value="Start de tijd"
			icon="play"
			iconPosition="start"
			disabled={!hint}
			onClick={onStart}
		/>
	</div>
);

type PaperClockProps = {
	// The round under way.
	round: PictionaryRound;
	// The seconds per round from the settings.
	roundSeconds: number;
	// The time the clock is read at, in milliseconds as Date.now() gives it.
	now: number;
	// Adds ADD_SECONDS to the time left.
	onAdd: () => void;
};

// The sheet while the player draws on paper: the time left, large, with "+ 30 sec"; without a limit the time drawn so
// far.
const PaperClock = ({
	round,
	roundSeconds,
	now,
	onAdd,
}: PaperClockProps) => (
	<div className="round-drawing-clock">
		<Title
			value={round.hasNoLimit ? 'Geen limiet' : 'Nog over'}
			size="caption-caps"
		/>
		<RoundClock clock={getRoundClock(round, roundSeconds, now)} />
		<p className="body round-drawing-clock-text">Teken op het papier. Het publiek ziet dezelfde klok op het publieksscherm.</p>
		{!round.hasNoLimit && (
			<Button
				{...ADD_TIME_BUTTON}
				variant="outline"
				onClick={onAdd}
			/>
		)}
	</div>
);

type RoundAnimeProps = {
	// The anime the player draws.
	anime: CatalogAnime;
	// Whether the time runs: another anime can no longer be taken, and on a phone the head makes room for the canvas.
	isStarted: boolean;
	// Takes another anime ("Andere anime").
	onSkip: () => void;
};

// The head of the panel: the anime's cover, "Jij tekent", its title, its facts and its genres, and before the time
// starts "Andere anime".
const RoundAnime = ({
	anime,
	isStarted,
	onSkip,
}: RoundAnimeProps) => (
	<div className={classNames('round-drawing-anime', isStarted && 'is-hidden')}>
		{anime.picture ? (
			<Media
				src={anime.picture}
				alt=""
				ratio="2by3"
				size={COVER_SIZE}
			/>
		) : (
			<PhotoPlaceholder
				ratio="2by3"
				size={COVER_SIZE}
			/>
		)}
		<div className="round-drawing-anime-text">
			<p className="body is-caption round-drawing-anime-label">Jij tekent</p>
			<Title
				text={getDisplayTitle(anime)}
				size="part"
			/>
			<p className="body is-small round-drawing-anime-facts">{getAnimeFacts(anime)}</p>
			<div className="round-drawing-anime-genres">
				{getGenreLabels(anime).map((genre) => (
					<Tag
						key={genre}
						value={genre}
						isPill
					/>
				))}
			</div>
		</div>
		{!isStarted && (
			<Button
				variant="outline"
				icon="arrow-left-right"
				ariaLabel="Andere anime"
				onClick={onSkip}
			/>
		)}
	</div>
);

type RoundPanelProps = {
	// The anime the player draws.
	anime: CatalogAnime;
	// Its hints, each a kind and its words.
	hints: AnimeHint[];
	// The round: the hints opened, and whether its time runs.
	round: PictionaryRound;
	// The seconds per round from the settings, on the start button of a phone.
	roundSeconds: number;
	// Opens a hint.
	onOpen: (hintIndex: number) => void;
	// Starts the time.
	onStart: () => void;
	// Takes another anime.
	onSkip: () => void;
	// Ends the round as not guessed.
	onNotGuessed: () => void;
	// Ends the round as guessed.
	onGuessed: () => void;
};

// The panel beside the sheet, which only the drawer sees: the anime, its hints as rows that open with a tap, and at its
// foot "Niet geraden" and "Geraden!" while the time runs. On a phone it holds "Start de tijd" before that, and while
// the time runs the hints still closed wait behind "Openen", so the canvas keeps its room.
const RoundPanel = ({
	anime,
	hints,
	round,
	roundSeconds,
	onOpen,
	onStart,
	onSkip,
	onNotGuessed,
	onGuessed,
}: RoundPanelProps) => {
	const [isShowingClosed, setIsShowingClosed] = useState(false);
	const isStarted = round.startedAt !== null;
	// Only on a phone (the stylesheet): the closed hints wait behind "Openen" while the time runs.
	const isHidingClosed = isStarted && !isShowingClosed;
	const closedCount = hints.length - round.drawnHints.length;

	const handleOpen = (hintIndex: number) => {
		setIsShowingClosed(false);
		onOpen(hintIndex);
	};

	return (
		<>
			<RoundAnime
				anime={anime}
				isStarted={isStarted}
				onSkip={onSkip}
			/>
			<div className="round-drawing-hints-head">
				<Title
					value="Hints"
					size="card"
				/>
				<p className="body is-small round-drawing-hints-note">Alleen jij ziet ze</p>
			</div>
			<ol className="round-drawing-hints">
				{hints.map((hint, index) => {
					const isOpen = round.drawnHints.includes(index);

					return (
						<li
							key={hint.text}
							className={classNames('round-drawing-hint', isHidingClosed && !isOpen && 'is-hidden')}
						>
							<HintRow
								hint={isOpen ? hint : null}
								number={index + 1}
								tag={isOpen ? getHintTag(round, index) : undefined}
								onOpen={() => handleOpen(index)}
							/>
						</li>
					);
				})}
			</ol>
			{isHidingClosed && closedCount > 0 && (
				<Interactive
					className="round-drawing-closed"
					onClick={() => setIsShowingClosed(true)}
				>
					<Icon name="eye" />
					{`Nog ${closedCount} ${closedCount === 1 ? 'hint' : 'hints'} dicht`}
					<span className="round-drawing-closed-action">Openen</span>
				</Interactive>
			)}
			{isStarted ? (
				<div className="round-drawing-actions">
					<Button
						variant="outline"
						value="Niet geraden"
						onClick={onNotGuessed}
					/>
					<Button
						value="Geraden!"
						icon="check"
						iconPosition="start"
						className="round-drawing-guessed"
						onClick={onGuessed}
					/>
				</div>
			) : (
				<div className="round-drawing-actions is-hidden">
					<Button
						value={`Start de tijd · ${formatRoundTime(roundSeconds)}`}
						icon="play"
						iconPosition="start"
						isWide
						disabled={round.drawnHints.length === 0}
						onClick={onStart}
					/>
				</div>
			)}
		</>
	);
};

type TimeUpDialogProps = {
	// Whether the dialog is open: while the time is up.
	open: boolean;
	// Ends the round as guessed.
	onGuessed: () => void;
	// Ends the round as not guessed.
	onNotGuessed: () => void;
	// Draws on with this many seconds more.
	onTimeAdd: (seconds: number) => void;
	// Draws on without a limit.
	onNoLimit: () => void;
};

// When the time is up: did someone just call the answer, or does the player draw on a little longer. Closing it draws on
// with 30 seconds more.
const TimeUpDialog = ({
	open,
	onGuessed,
	onNotGuessed,
	onTimeAdd,
	onNoLimit,
}: TimeUpDialogProps) => (
	<Modal
		open={open}
		title="De tijd is om"
		text="Riep iemand net het goede antwoord?"
		className="time-up"
		onClose={() => onTimeAdd(ADD_SECONDS)}
	>
		<div className="time-up-endings">
			<Button
				value="Geraden!"
				icon="check"
				iconPosition="start"
				isWide
				onClick={onGuessed}
			/>
			<Button
				variant="outline"
				value="Niet geraden"
				isWide
				onClick={onNotGuessed}
			/>
		</div>
		<p className="body is-small time-up-or">Of teken nog even verder</p>
		<div className="time-up-extra">
			<Button
				{...ADD_TIME_BUTTON}
				variant="outline"
				size="small"
				onClick={() => onTimeAdd(ADD_SECONDS)}
			/>
			<Button
				variant="outline"
				size="small"
				value="1 minuut"
				icon="plus"
				iconPosition="start"
				ariaLabel="1 minuut erbij"
				onClick={() => onTimeAdd(60)}
			/>
			<Button
				variant="outline"
				size="small"
				value="Geen limiet"
				onClick={onNoLimit}
			/>
		</div>
	</Modal>
);

const RoundDrawing = ({
	anime,
	hints,
	round,
	roundSeconds,
	now,
	drawingPlace,
	drawing,
	onDrawingChange,
	onRoundChange,
	onStart,
	onSkip,
	onEnd,
}: RoundDrawingProps) => {
	// Only for the words under the hint. The page renders in the browser only (the dashboard waits for the session), so
	// the width is known at once.
	const isBelowDesktop = useMediaQuery(BELOW_DESKTOP_QUERY);
	const isStarted = round.startedAt !== null;
	const firstIndex = round.drawnHints[0];
	const openHint = firstIndex === undefined ? undefined : hints[firstIndex];
	const isTimeUp = getDrawnTime(round, roundSeconds, now).isTimeUp;

	const handleTimeAdd = (seconds: number) => onRoundChange(addSeconds(round, roundSeconds, seconds, Date.now()));
	const endRound = (isGuessed: boolean) => onEnd(isGuessed, getDrawnTime(round, roundSeconds, Date.now()));
	const handleGuessed = () => endRound(true);
	const handleNotGuessed = () => endRound(false);

	// Before the time starts a hint opened replaces the one opened before, so the player can still choose; once it runs,
	// it is drawn as well.
	const handleOpen = (hintIndex: number) => onRoundChange({
		...round,
		drawnHints: isStarted ? [...round.drawnHints, hintIndex] : [hintIndex],
	});

	// The host ends the round without reaching for the screen. Not before the time runs, not while the time-up dialog
	// asks how it ended, and not when the key belongs to something else (isKeyTaken.ts): a field, a dialog such as the
	// settings, a focused button.
	useHotkey(GUESSED_KEYS, (event) => {
		if (!isStarted || isTimeUp || isKeyTaken(event)) {
			return false;
		}

		handleGuessed();
	});

	return (
		<>
			<Columns className="round-drawing">
				<Column
					span={{
						default: 12,
						desktop: 8,
					}}
					className="round-drawing-sheet"
				>
					{!isStarted && (
						<RoundStart
							hint={openHint}
							text={getStartText(Boolean(openHint), isBelowDesktop)}
							onStart={onStart}
						/>
					)}
					{isStarted && drawingPlace === 'screen' && (
						<DrawingCanvas
							drawing={drawing}
							onDrawingChange={onDrawingChange}
						/>
					)}
					{isStarted && drawingPlace === 'paper' && (
						<PaperClock
							round={round}
							roundSeconds={roundSeconds}
							now={now}
							onAdd={() => handleTimeAdd(ADD_SECONDS)}
						/>
					)}
				</Column>
				<Column
					span={{
						default: 12,
						desktop: 4,
					}}
					className="round-drawing-panel"
				>
					<RoundPanel
						anime={anime}
						hints={hints}
						round={round}
						roundSeconds={roundSeconds}
						onOpen={handleOpen}
						onStart={onStart}
						onSkip={onSkip}
						onNotGuessed={handleNotGuessed}
						onGuessed={handleGuessed}
					/>
				</Column>
			</Columns>
			<TimeUpDialog
				open={isTimeUp}
				onGuessed={handleGuessed}
				onNotGuessed={handleNotGuessed}
				onTimeAdd={handleTimeAdd}
				onNoLimit={() => onRoundChange({
					...round,
					hasNoLimit: true,
				})}
			/>
		</>
	);
};

export default RoundDrawing;
