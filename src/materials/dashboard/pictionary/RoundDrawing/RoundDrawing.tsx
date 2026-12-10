import { useEffect, useEffectEvent, useState } from 'react';

import type { CatalogAnime } from '@/data/pictionary/animeCatalog';
import { useWikiPictures } from '@/data/pictionary/useWikiPictures';
import { BELOW_DESKTOP_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { classNames } from '@/lib/classNames';
import { isKeyTaken } from '@/lib/isKeyTaken';
import type { PictionaryHint } from '@/lib/pictionary/buildHints';
import { getImageSearchUrl } from '@/lib/pictionary/getImageSearchUrl';
import type { DrawingPlace } from '@/lib/pictionary/pictionarySettings';
import { getDisplayTitle } from '@/lib/pictionary/readAnimeCatalog';
import type { PictionaryDrawing } from '@/lib/pictionary/renderDrawing';
import { addSeconds, formatRoundTime, getElapsedSeconds, getRemainingSeconds } from '@/lib/pictionary/savedRound';
import type { PictionaryRound } from '@/lib/pictionary/savedRound';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Progress from '@/materials/basics/Progress/Progress';
import Title from '@/materials/basics/Title/Title';
import Modal from '@/materials/components/Modal/Modal';
import CompactHints from '@/materials/dashboard/pictionary/CompactHints/CompactHints';
import DrawingCanvas from '@/materials/dashboard/pictionary/DrawingCanvas/DrawingCanvas';
import HintsHead from '@/materials/dashboard/pictionary/HintsHead/HintsHead';
import HintTile from '@/materials/dashboard/pictionary/HintTile/HintTile';
import type { SegmentedControlItem } from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import Field from '@/materials/forms/Field/Field';

// The round itself: the time left on top with "Geraden!" to end it, and below it the hints, large when the player draws
// on paper and small beside the canvas when they draw on this screen.

export type RoundDrawingProps = {
	// The anime the player draws.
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
	// Called with the drawing after every change on the canvas.
	onDrawingChange: (drawing: PictionaryDrawing) => void;
	// Called with the changed round: time added, the limit taken off, or a hint drawn as well.
	onRoundChange: (round: PictionaryRound) => void;
	// Ends the round, with the seconds it took when it was guessed, or null when it was not.
	onEnd: (guessedAfterSeconds: number | null) => void;
};

// How often the clock is read; more often than once a second, so a second never shows late.
const TICK_MS = 250;
// From this many seconds left, the time turns red.
const ENDING_SECONDS = 10;
// The time the "+" button beside the clock adds.
const ADD_SECONDS = 30;

// The keys that press "Geraden!": Enter on a keyboard, and the "next" button of a presentation clicker, which sends
// PageDown or the right arrow.
const GUESSED_KEYS = ['Enter', 'PageDown', 'ArrowRight'];

// The extra time the host can give when the time is up; 'none' takes the limit off.
type ExtraTime = '15' | '30' | '60' | 'none';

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
	// The round under way.
	round: PictionaryRound;
	// The seconds per round from the settings.
	roundSeconds: number;
	// The time the clock is read at, in milliseconds as Date.now() gives it.
	now: number;
	// Where the player draws: on paper the clock is jumbo, beside the canvas it is smaller.
	drawingPlace: DrawingPlace;
	// Adds ADD_SECONDS to the time left.
	onAdd: () => void;
};

// The time left, large, with its words and a bar that empties; red in the last seconds. Without a limit it counts up.
const RoundClock = ({
	round,
	roundSeconds,
	now,
	drawingPlace,
	onAdd,
}: RoundClockProps) => {
	const clockSize = drawingPlace === 'screen' ? 'display' : 'jumbo';

	if (round.hasNoLimit) {
		return (
			<div className="round-drawing-clock">
				<p className="round-drawing-time">
					<Title
						text={formatRoundTime(getElapsedSeconds(round, now))}
						size={clockSize}
						element="span"
					/>
					<span className="round-drawing-label">Geen limiet</span>
				</p>
			</div>
		);
	}

	const remaining = getRemainingSeconds(round, roundSeconds, now);
	const isEnding = remaining <= ENDING_SECONDS;
	const label = isEnding ? `Nog ${remaining} seconden` : 'Teken je hint';

	return (
		<div className={classNames('round-drawing-clock', isEnding && 'is-ending')}>
			<p className="round-drawing-time">
				<Title
					text={formatRoundTime(remaining)}
					size={clockSize}
					element="span"
				/>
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

type ImageSearchButtonProps = {
	// Google Images for the hint drawn now.
	url: string;
};

// The button that opens more pictures of the hint drawn now, in a new tab.
const ImageSearchButton = ({ url }: ImageSearchButtonProps) => (
	<Button
		variant="outline"
		size="small"
		value="Meer plaatjes op Google"
		icon="arrow-up-right"
		url={url}
		target="_blank"
	/>
);

type ExtraHintsProps = {
	// The hints, each with a picture.
	hints: PictionaryHint[];
	// The round under way, for the hints drawn so far.
	round: PictionaryRound;
	// Whether the words and pictures show; false while the hints are hidden.
	isShowingHints: boolean;
	// 'extra' beside the hint drawn on paper, 'row' compact beside the canvas.
	variant: 'extra' | 'row';
	// Draws a hint as well.
	onDrawAlso: (hintIndex: number) => void;
};

// The hints beside the one drawn now, under "Niemand raadt het?": "Teken erbij" for one not drawn yet, "Getekend" for
// one drawn before.
const ExtraHints = ({
	hints,
	round,
	isShowingHints,
	variant,
	onDrawAlso,
}: ExtraHintsProps) => {
	const currentHintIndex = round.drawnHints.at(-1);

	return (
		<>
			<p className="body is-small round-drawing-heading">Niemand raadt het? Teken er een bij</p>
			{hints.map((hint, index) => {
				if (index === currentHintIndex) {
					return null;
				}

				const isDrawn = round.drawnHints.includes(index);

				return (
					<HintTile
						key={hint.text}
						hint={isShowingHints ? hint : null}
						number={index + 1}
						variant={variant}
						action={isDrawn ? undefined : {
							value: 'Teken erbij',
							onClick: () => onDrawAlso(index),
						}}
						status={isDrawn ? 'Getekend' : undefined}
					/>
				);
			})}
		</>
	);
};

type TimeUpDialogProps = {
	// Whether the dialog is open: while the time is up.
	open: boolean;
	// The extra time chosen.
	extraTime: ExtraTime;
	// Called with the extra time the host picks.
	onExtraTimeChange: (extraTime: ExtraTime) => void;
	// Draws on with the extra time chosen.
	onDrawMore: () => void;
	// Ends the round as not guessed.
	onNotGuessed: () => void;
	// Ends the round as guessed.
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
		onOpenChange={(isOpen) => {
			if (!isOpen) {
				onDrawMore();
			}
		}}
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
	// The hints, each with a picture.
	hints: PictionaryHint[];
	// The round under way.
	round: PictionaryRound;
	// The place of the hint drawn now, or undefined while the player draws something they know themselves.
	currentHintIndex: number | undefined;
	// The hint drawn now, or null while there is none or the hints are hidden.
	visibleHint: PictionaryHint | null;
	// Whether the words and pictures show; false while the hints are hidden.
	isShowingHints: boolean;
	// Google Images for the hint drawn now, or null while there is none or the hints are hidden.
	imageSearchUrl: string | null;
	// Hides every hint at once, or shows them again.
	onHintsToggle: () => void;
	// Draws a hint as well.
	onDrawAlso: (hintIndex: number) => void;
};

type PaperRoundProps = RoundLayoutProps & {
	// The anime the player draws, its title under the hints.
	anime: CatalogAnime;
	// The host of the anime's Fandom wiki, for real pictures of the hint drawn now, or null.
	wiki: string | null;
};

type ScreenRoundProps = RoundLayoutProps & {
	// The drawing on this screen.
	drawing: PictionaryDrawing;
	// Called with the drawing after every change on the canvas.
	onDrawingChange: (drawing: PictionaryDrawing) => void;
};

// Drawing on paper: the hint drawn now large, with real pictures from the anime's wiki and a button to more on Google,
// the other two beside it.
const PaperRound = ({
	anime,
	hints,
	round,
	currentHintIndex,
	visibleHint,
	isShowingHints,
	imageSearchUrl,
	onHintsToggle,
	onDrawAlso,
	wiki,
}: PaperRoundProps) => {
	const drawnSearch = currentHintIndex === undefined ? undefined : hints[currentHintIndex]?.search;
	// More pictures of the hint drawn now, to browse. Without an answer its own picture stays: a failing wiki or network
	// must not take the hint away.
	const pictures = useWikiPictures(wiki, drawnSearch ?? null) ?? [];

	return (
		<>
			<HintsHead
				value="Je tekent"
				isShowingHints={isShowingHints}
				onHintsToggle={onHintsToggle}
			/>
			<Columns>
				<Column
					span={{
						default: 12,
						desktop: 7,
					}}
					className="round-drawing-current"
				>
					{currentHintIndex === undefined ? <OwnHint /> : (
						<HintTile
							hint={visibleHint}
							number={currentHintIndex + 1}
							variant="current"
							isChosen
							pictures={pictures}
						/>
					)}
					{imageSearchUrl && <ImageSearchButton url={imageSearchUrl} />}
				</Column>
				<Column
					span={{
						default: 12,
						desktop: 5,
					}}
					className="round-drawing-extra"
				>
					<ExtraHints
						hints={hints}
						round={round}
						isShowingHints={isShowingHints}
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
// the hint drawn now is a card above it, with the others as small buttons.
const ScreenRound = ({
	hints,
	round,
	currentHintIndex,
	visibleHint,
	isShowingHints,
	imageSearchUrl,
	onHintsToggle,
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
				className="round-drawing-hints"
			>
				{isBelowDesktop ? (
					<CompactHints
						hints={hints}
						drawnHints={round.drawnHints}
						isShowingHints={isShowingHints}
						url={imageSearchUrl}
						onHintsToggle={onHintsToggle}
						onDrawAlso={onDrawAlso}
					/>
				) : (
					<div className="round-drawing-tiles">
						<HintsHead
							value="Je tekent"
							isShowingHints={isShowingHints}
							onHintsToggle={onHintsToggle}
						/>
						{currentHintIndex === undefined ? <OwnHint /> : (
							<HintTile
								hint={visibleHint}
								number={currentHintIndex + 1}
								variant="row"
								isChosen
							/>
						)}
						{imageSearchUrl && <ImageSearchButton url={imageSearchUrl} />}
						<ExtraHints
							hints={hints}
							round={round}
							isShowingHints={isShowingHints}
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
				className="round-drawing-canvas"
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
	const [isShowingHints, setIsShowingHints] = useState(false);
	const [extraTime, setExtraTime] = useState<ExtraTime>('30');
	// Undefined while the player draws something they know themselves.
	const currentHintIndex = round.drawnHints.at(-1);
	const drawnHint = currentHintIndex === undefined ? undefined : hints[currentHintIndex];
	const visibleHint = isShowingHints && drawnHint ? drawnHint : null;
	const isTimeUp = now !== null && !round.hasNoLimit && getRemainingSeconds(round, roundSeconds, now) === 0;

	useEffect(() => {
		const timer = window.setInterval(() => setNow(Date.now()), TICK_MS);

		return () => window.clearInterval(timer);
	}, []);

	const handleAdd = (seconds: number) => onRoundChange(addSeconds(round, roundSeconds, seconds, Date.now()));
	const handleGuessed = () => onEnd(getElapsedSeconds(round, Date.now()));

	// The host ends the round without reaching for the screen. Not while the time-up dialog asks how it ended, and not
	// when the key belongs to something else (isKeyTaken.ts): a field, a dialog such as the settings, a focused button.
	const handleGuessedKey = useEffectEvent((event: KeyboardEvent) => {
		if (isTimeUp || !GUESSED_KEYS.includes(event.key) || isKeyTaken(event)) {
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
		hints,
		round,
		currentHintIndex,
		visibleHint,
		isShowingHints,
		imageSearchUrl: visibleHint ? getImageSearchUrl(anime, visibleHint.search) : null,
		onHintsToggle: () => setIsShowingHints(!isShowingHints),
		onDrawAlso: (hintIndex) => onRoundChange({
			...round,
			drawnHints: [...round.drawnHints, hintIndex],
		}),
	};

	return (
		<div className={classNames('round-drawing', drawingPlace === 'screen' && 'is-screen')}>
			<div className="round-drawing-controls">
				<RoundClock
					round={round}
					roundSeconds={roundSeconds}
					now={now ?? round.startedAt ?? 0}
					drawingPlace={drawingPlace}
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
					anime={anime}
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
