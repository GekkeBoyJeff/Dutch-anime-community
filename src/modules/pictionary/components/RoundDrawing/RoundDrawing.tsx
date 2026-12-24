import { useState } from 'react';

import { BELOW_DESKTOP_QUERY } from '@/design-system/breakpoints.mjs';
import { useHotkey } from '@/hooks/useHotkey';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { classNames } from '@/lib/classNames';
import { isKeyTaken } from '@/lib/isKeyTaken';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import Modal from '@/materials/components/Modal/Modal';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import Field from '@/materials/forms/Field/Field';
import AnimePicker from '@/modules/pictionary/components/AnimePicker/AnimePicker';
import DrawingCanvas from '@/modules/pictionary/components/DrawingCanvas/DrawingCanvas';
import HintRow from '@/modules/pictionary/components/HintRow/HintRow';
import RoundClock from '@/modules/pictionary/components/RoundClock/RoundClock';
import type { AnimeCatalog, CatalogAnime } from '@/modules/pictionary/data/animeCatalog';
import type { AnimeHint } from '@/modules/pictionary/data/animeHints';
import { getGenreLabels } from '@/modules/pictionary/lib/animeFilters';
import type { DrawingPlace } from '@/modules/pictionary/lib/pictionarySettings';
import { getAnimeFacts, getDisplayTitle } from '@/modules/pictionary/lib/readAnimeCatalog';
import type { PictionaryDrawing } from '@/modules/pictionary/lib/renderDrawing';
import type { PictionaryRound, RoundDrawnTime } from '@/modules/pictionary/lib/savedRound';
import { ADD_SECONDS, ADD_TIME_BUTTON, addSeconds, formatRoundTime, getDrawnTime, getRoundClock, OWN_IDEA_TITLE } from '@/modules/pictionary/lib/savedRound';

export type RoundDrawingProps = {
	// The anime the player draws: the card's, or in a round without a card the one they named; null while they named
	// none.
	anime: CatalogAnime | null;
	// Every anime, to name the one drawn in a round without a card; null while they load.
	catalog: AnimeCatalog | null;
	// Its hints, each a kind and its words: one to three; none in a round without a card.
	hints: AnimeHint[];
	// The round: the hints opened, whether it is one without a card, and whether its time runs.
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
	// Called with the changed round: a hint opened, the anime of a round without a card named, time added, or the limit
	// taken off.
	onRoundChange: (round: PictionaryRound) => void;
	// Leaves the card for an idea of the player's own, without hints ("Liever iets van jezelf tekenen"), before the time
	// starts.
	onOwnIdea: () => void;
	// Starts the time ("Start de tijd"), with the hint the player opened or their own idea.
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

// What a round without a card is called where the player sees what they draw: on the sheet and in the panel's head.
const OWN_IDEA_HEADING = 'Je eigen idee';

// The word beside an open hint: the first one opened is the one the player draws, the others are drawn as well.
const getHintTag = (round: PictionaryRound, hintIndex: number): string => (round.drawnHints[0] === hintIndex ? 'Je tekent' : 'Erbij');

// What the sheet says before the time starts: where the hints are, which stand right of the sheet on a desktop and
// under it below that, or, once the player knows what they draw, that the time runs at once.
const getStartText = (canStart: boolean, isBelowDesktop: boolean): string => {
	if (!canStart) {
		return `Kies ${isBelowDesktop ? 'hieronder' : 'rechts'} wat je tekent. Het publiek ziet de hints nooit.`;
	}

	return 'Klaar bij het tekenvel? De tijd loopt meteen, ook op het publieksscherm.';
};

type RoundStartProps = {
	// What the player draws: the words of the hint they opened, or their own idea; null while every hint is closed.
	idea: string | null;
	// What it says under it (getStartText).
	text: string;
	// Whether the time can start: once a hint is open, and at once without a card.
	canStart: boolean;
	// Starts the time.
	onStart: () => void;
};

// The sheet before the time starts: "Open een hint", or what the player draws, large, with "Start de tijd", which waits
// for it. On a phone that button is in the panel instead.
const RoundStart = ({
	idea,
	text,
	canStart,
	onStart,
}: RoundStartProps) => (
	<div className="round-drawing-start">
		<IconMark
			icon={idea ? 'edit' : 'eye'}
			size="xl"
			tone={idea ? 'yellow' : 'muted'}
		/>
		<Title
			text={idea ?? 'Open een hint'}
			size={3}
			element="p"
		/>
		<p className="body round-drawing-start-text">{text}</p>
		<Button
			value="Start de tijd"
			icon="play"
			iconPosition="start"
			disabled={!canStart}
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
	<div className={classNames('round-drawing-head', isStarted && 'is-hidden')}>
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
		<div className="round-drawing-head-text">
			<p className="body is-caption round-drawing-head-label">Jij tekent</p>
			<Title
				text={getDisplayTitle(anime)}
				size="part"
			/>
			<p className="body is-small round-drawing-head-facts">{getAnimeFacts(anime)}</p>
			<div className="round-drawing-head-genres">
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

type RoundOwnIdeaProps = {
	// Every anime, to name the one drawn; null while they load.
	catalog: AnimeCatalog | null;
	// The anime the player named, or null while they named none.
	anime: CatalogAnime | null;
	// Whether the time runs: on a phone the head then makes room for the canvas.
	isStarted: boolean;
	// Names the anime, or lets it go when the player types again.
	onAnimeChange: (anime: CatalogAnime | null) => void;
};

// The panel in a round without a card: the head that says the player draws an idea of their own, without hints, and
// the field where they name its anime, during the round or after it.
const RoundOwnIdea = ({
	catalog,
	anime,
	isStarted,
	onAnimeChange,
}: RoundOwnIdeaProps) => (
	<>
		<div className={classNames('round-drawing-head', isStarted && 'is-hidden')}>
			<IconMark
				icon="edit"
				size="l"
				shape="square"
			/>
			<div className="round-drawing-head-text">
				<p className="body is-caption round-drawing-head-label">{OWN_IDEA_TITLE}</p>
				<Title
					value={OWN_IDEA_HEADING}
					size="part"
				/>
				<p className="body is-small round-drawing-head-facts">Geen kaart, geen hints</p>
			</div>
		</div>
		<Field
			label="Welke anime teken je?"
			description="Mag ook na de ronde. Het publieksscherm laat het pas zien als de ronde klaar is."
		>
			<AnimePicker
				catalog={catalog}
				value={anime}
				onValueChange={onAnimeChange}
			/>
		</Field>
	</>
);

type RoundHintsProps = {
	// The hints, each a kind and its words.
	hints: AnimeHint[];
	// The round: the hints opened, and whether its time runs.
	round: PictionaryRound;
	// Opens a hint.
	onOpen: (hintIndex: number) => void;
};

// The hints as rows that open with a tap, under "Hints · Alleen jij ziet ze". On a phone, while the time runs, the hints
// still closed wait behind "Openen", so the canvas keeps its room.
const RoundHints = ({
	hints,
	round,
	onOpen,
}: RoundHintsProps) => {
	const [isShowingClosed, setIsShowingClosed] = useState(false);
	// Only on a phone (the stylesheet): the closed hints wait behind "Openen" while the time runs.
	const isHidingClosed = round.startedAt !== null && !isShowingClosed;
	const closedCount = hints.length - round.drawnHints.length;

	const handleOpen = (hintIndex: number) => {
		setIsShowingClosed(false);
		onOpen(hintIndex);
	};

	return (
		<>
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
		</>
	);
};

type RoundPanelProps = {
	// The anime the player draws, or null in a round without a card while they named none.
	anime: CatalogAnime | null;
	// Every anime, to name the one drawn in a round without a card; null while they load.
	catalog: AnimeCatalog | null;
	// Its hints, each a kind and its words.
	hints: AnimeHint[];
	// The round: the hints opened, whether it is one without a card, and whether its time runs.
	round: PictionaryRound;
	// The seconds per round from the settings, on the start button of a phone.
	roundSeconds: number;
	// Whether the time can start, for the start button of a phone.
	canStart: boolean;
	// Opens a hint.
	onOpen: (hintIndex: number) => void;
	// Names the anime of a round without a card, or lets it go.
	onAnimeChange: (anime: CatalogAnime | null) => void;
	// Leaves the card for an idea of the player's own ("Liever iets van jezelf tekenen").
	onOwnIdea: () => void;
	// Starts the time.
	onStart: () => void;
	// Takes another anime.
	onSkip: () => void;
	// Ends the round as not guessed.
	onNotGuessed: () => void;
	// Ends the round as guessed.
	onGuessed: () => void;
};

// The panel beside the sheet, which only the drawer sees: the anime and its hints, or in a round without a card the
// player's own idea with the field to name its anime, and at its foot "Niet geraden" and "Geraden!" while the time
// runs. Before that it offers to draw an idea of one's own instead of the card, and on a phone it holds "Start de tijd".
const RoundPanel = ({
	anime,
	catalog,
	hints,
	round,
	roundSeconds,
	canStart,
	onOpen,
	onAnimeChange,
	onOwnIdea,
	onStart,
	onSkip,
	onNotGuessed,
	onGuessed,
}: RoundPanelProps) => {
	const isStarted = round.startedAt !== null;

	return (
		<Card className="round-drawing-panel">
			{round.isOwnIdea && (
				<RoundOwnIdea
					catalog={catalog}
					anime={anime}
					isStarted={isStarted}
					onAnimeChange={onAnimeChange}
				/>
			)}
			{!round.isOwnIdea && anime && (
				<RoundAnime
					anime={anime}
					isStarted={isStarted}
					onSkip={onSkip}
				/>
			)}
			{!round.isOwnIdea && (
				<RoundHints
					hints={hints}
					round={round}
					onOpen={onOpen}
				/>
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
				<div className="round-drawing-foot">
					<Button
						value={`Start de tijd · ${formatRoundTime(roundSeconds)}`}
						icon="play"
						iconPosition="start"
						isWide
						disabled={!canStart}
						className="is-hidden"
						onClick={onStart}
					/>
					{!round.isOwnIdea && (
						<Button
							variant="text"
							value="Liever iets van jezelf tekenen"
							icon="edit"
							iconPosition="start"
							onClick={onOwnIdea}
						/>
					)}
				</div>
			)}
		</Card>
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

/**
 * RoundDrawing is a round of Anime Pictionary from the first hint to how it ended: the sheet, where the player opens a
 * hint and starts the time and then draws on this screen or sees the clock while drawing on paper, and beside it the
 * panel with the anime and its hints, which only the drawer sees, with "Geraden!" to end it; in a round without a card
 * the panel holds the player's own idea instead, with the field where they name its anime. On a tablet and a phone the
 * panel stands under the sheet; on a phone it holds "Start de tijd", and while the time runs only the hints opened.
 * The panel is a Card; the sheet is not, because it is as high as the room the page leaves, and a Card's flex boxes
 * would grow with a clock or start text taller than that, where the sheet cuts it evenly at the top and the bottom.
 */
const RoundDrawing = ({
	anime,
	catalog,
	hints,
	round,
	roundSeconds,
	now,
	drawingPlace,
	drawing,
	onDrawingChange,
	onRoundChange,
	onOwnIdea,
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
	// What the player draws, large on the sheet before the time starts: their own idea, or the hint they opened.
	const idea = round.isOwnIdea ? OWN_IDEA_HEADING : openHint?.text ?? null;
	// A round with a card waits for a hint; one without a card can start at once.
	const canStart = round.isOwnIdea || round.drawnHints.length > 0;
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

	const handleAnimeChange = (namedAnime: CatalogAnime | null) => onRoundChange({
		...round,
		malId: namedAnime?.mal_id ?? null,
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
							idea={idea}
							text={getStartText(canStart, isBelowDesktop)}
							canStart={canStart}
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
				>
					<RoundPanel
						anime={anime}
						catalog={catalog}
						hints={hints}
						round={round}
						roundSeconds={roundSeconds}
						canStart={canStart}
						onOpen={handleOpen}
						onAnimeChange={handleAnimeChange}
						onOwnIdea={onOwnIdea}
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
