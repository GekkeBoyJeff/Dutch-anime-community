import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import Media from '@/materials/basics/Media/Media';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import DrawingView from '@/modules/pictionary/components/DrawingView/DrawingView';
import RoundClock from '@/modules/pictionary/components/RoundClock/RoundClock';
import RoundStamp from '@/modules/pictionary/components/RoundStamp/RoundStamp';
import TodayDrawings from '@/modules/pictionary/components/TodayDrawings/TodayDrawings';
import type { TodayDrawing } from '@/modules/pictionary/components/TodayDrawings/TodayDrawings';
import type { AnimeHint } from '@/modules/pictionary/data/animeHints';
import type { EndedRound } from '@/modules/pictionary/data/todayRounds';
import { HINT_KINDS } from '@/modules/pictionary/lib/hintShape';
import type { PublicScreenState } from '@/modules/pictionary/lib/publicScreen';
import type { DrawingStroke, PictionaryDrawing } from '@/modules/pictionary/lib/renderDrawing';
import type { PictionaryRound } from '@/modules/pictionary/lib/savedRound';
import { formatRoundOutcome, getRoundClock, getRoundDay, getRoundOutcomeTone } from '@/modules/pictionary/lib/savedRound';

export type PictionaryPublicScreenProps = {
	// What the game says the audience sees now; the wait until it has said anything.
	state: PublicScreenState;
	// The line being drawn now, drawn over the drawing; null between lines.
	live: DrawingStroke | null;
	// The time the round's clock is read at, in milliseconds as Date.now() gives it.
	now: number;
	// Today's rounds on this device, the last one first, shown between rounds.
	todayDrawings: TodayDrawing[];
	// Whether the game in the other window answers.
	isConnected: boolean;
	// Whether the game was there and is gone: its window closed, or it stopped answering.
	hasGameLeft: boolean;
	// Whether the window is in full screen: then it waits with "Raad mee!" instead of saying what to do with it.
	isFullScreen: boolean;
	// Asks the browser for full screen ("Volledig scherm").
	onFullScreen: () => void;
};

// The widest DAC's logo in the bar and the anime's cover are drawn.
const LOGO_SIZE = 80;
const COVER_SIZE = 120;

// How many of today's rounds the wait shows: the last ones, in one row.
const SHOWN_TODAY_DRAWINGS = 4;

type PublicScreenBarProps = {
	// The event in the corner.
	eventName?: string;
};

// The bar on top: DAC's logo with "Dutch Anime Community" and "Anime Pictionary", and between rounds the event.
const PublicScreenBar = ({ eventName }: PublicScreenBarProps) => (
	<header className="pictionary-public-screen-bar">
		<Media
			variant="plain"
			src="/media/dac-logo-cutout.svg"
			alt=""
			size={LOGO_SIZE}
			ratio="1by1"
			mode="fit"
		/>
		<p className="pictionary-public-screen-brand">
			<Title
				text="Dutch Anime Community"
				size={3}
				element="span"
			/>
			<span className="body is-large pictionary-public-screen-app">Anime Pictionary</span>
		</p>
		{eventName && <p className="body is-large pictionary-public-screen-event">{eventName}</p>}
	</header>
);

type PublicScreenSetupProps = {
	// Whether the game in the other window answers.
	isConnected: boolean;
	// Asks the browser for full screen.
	onFullScreen: () => void;
};

// The card the host sees when the window opens: what to do with it, full screen, and whether the game answers.
const PublicScreenSetup = ({
	isConnected,
	onFullScreen,
}: PublicScreenSetupProps) => (
	<div
		className="pictionary-public-screen-setup"
		data-colorset="white"
	>
		<Title
			text="Dit is het publieksscherm"
			size={3}
			element="h1"
		/>
		<p className="body pictionary-public-screen-setup-text">
			Sleep dit venster naar de beamer en zet het op volledig scherm. Het publiek ziet hier de tekening en de klok, en pas na de ronde het antwoord.
		</p>
		<Button
			value="Volledig scherm"
			icon="expand"
			iconPosition="start"
			onClick={onFullScreen}
		/>
		<Tag
			value={isConnected ? 'Verbonden met het tekenscherm' : 'Niet verbonden met het tekenscherm'}
			tone={isConnected ? 'good' : 'expired'}
			look="control"
		/>
	</div>
);

type PublicScreenWaitingProps = {
	// Today's rounds, the last one first.
	todayDrawings: TodayDrawing[];
};

// Between rounds: "Raad mee!", and today's last drawings with how their rounds ended.
const PublicScreenWaiting = ({ todayDrawings }: PublicScreenWaitingProps) => (
	<div className="pictionary-public-screen-waiting">
		<Title
			text="Raad mee!"
			size="display"
			element="h1"
		/>
		<Title
			text="De volgende ronde begint zo."
			size={2}
			element="p"
			className="pictionary-public-screen-next"
		/>
		{todayDrawings.length > 0 && (
			<TodayDrawings
				items={todayDrawings.slice(0, SHOWN_TODAY_DRAWINGS)}
				layout="row"
			/>
		)}
	</div>
);

type PublicScreenPaperProps = {
	// The drawing, also while it is being made.
	drawing: PictionaryDrawing;
	// How the round ended, for the day in DAC's stamp. Defaults to none: no stamp, while the time runs.
	round?: EndedRound;
	// The event in that stamp. Defaults to none.
	eventName?: string | null;
};

// The drawing on its white sheet, as large as fits, with DAC's stamp in its corner once the round ended. The sheet is
// drawn here, not as a Card: it carries the white colorset itself on the yellow screen, so the drawing and the stamp
// read the white surface's colours, and it stands out by a large shadow instead of a line.
const PublicScreenPaper = ({
	drawing,
	round,
	eventName = null,
}: PublicScreenPaperProps) => (
	<div
		className="pictionary-public-screen-paper"
		data-colorset="white"
	>
		<DrawingView drawing={drawing} />
		{round && (
			<RoundStamp
				eventName={eventName}
				day={getRoundDay(round)}
				size="s"
			/>
		)}
	</div>
);

type PublicScreenDrawingProps = {
	// The round under way, from which the clock is counted.
	round: PictionaryRound;
	// The seconds per round from the settings.
	roundSeconds: number;
	// The drawing as it is made, or null when the player draws on paper.
	drawing: PictionaryDrawing | null;
	// The line being drawn now.
	live: DrawingStroke | null;
	// The time the clock is read at.
	now: number;
};

// While the time runs: the drawing as it is made beside the round's number and its clock; drawn on paper only the
// clock, large, with where to look.
const PublicScreenDrawing = ({
	round,
	roundSeconds,
	drawing,
	live,
	now,
}: PublicScreenDrawingProps) => (
	<div className={classNames('pictionary-public-screen-round', !drawing && 'is-paper')}>
		{drawing && (
			<PublicScreenPaper
				drawing={{
					...drawing,
					live,
				}}
			/>
		)}
		<div className="pictionary-public-screen-side">
			{round.number !== null && (
				<Title
					text={`Ronde ${round.number}`}
					size="caption-caps"
				/>
			)}
			<Title
				text="Raad de anime!"
				size="headline"
				element="h1"
			/>
			<RoundClock clock={getRoundClock(round, roundSeconds, now)} />
			<p className="body is-large pictionary-public-screen-side-text">
				{drawing ? 'Roep je antwoord naar de tekenaar.' : 'Kijk naar het papier en roep je antwoord naar de tekenaar.'}
			</p>
		</div>
	</div>
);

type PublicScreenAnswerProps = {
	// The finished drawing, or null for a round drawn on paper.
	drawing: PictionaryDrawing | null;
	// How the round ended: the anime it was and its cover, how fast it was guessed, and the day for the stamp.
	round: EndedRound;
	// The event in that stamp, or null for none.
	eventName: string | null;
	// The hints that were drawn; none for a round without a card.
	drawnHints: AnimeHint[];
};

// After a round: the drawing with DAC's stamp in it, beside the anime's cover and title, how fast it was guessed, and
// the hints that were drawn. Drawn on paper there is no drawing, and the stamp stands under the rest.
const PublicScreenAnswer = ({
	drawing,
	round,
	eventName,
	drawnHints,
}: PublicScreenAnswerProps) => (
	<div className={classNames('pictionary-public-screen-round', !drawing && 'is-paper')}>
		{drawing && (
			<PublicScreenPaper
				drawing={drawing}
				round={round}
				eventName={eventName}
			/>
		)}
		<div className="pictionary-public-screen-side">
			{round.picture && (
				<Media
					src={round.picture}
					alt=""
					ratio="1by1"
					size={COVER_SIZE}
				/>
			)}
			<Title
				text="Het was"
				size="caption-caps"
			/>
			<Title
				text={round.title}
				size="headline"
				element="h1"
			/>
			<Tag
				value={formatRoundOutcome(round.guessedAfterSeconds)}
				tone={getRoundOutcomeTone(round.guessedAfterSeconds)}
				icon={round.guessedAfterSeconds === null ? undefined : 'check'}
				isPill
			/>
			{drawnHints.length > 0 && (
				<div className="pictionary-public-screen-drawn">
					<Title
						text="Getekend"
						size="caption-caps"
					/>
					<ul className="pictionary-public-screen-hints">
						{drawnHints.map((hint) => (
							<li
								key={hint.text}
								className="pictionary-public-screen-hint"
							>
								<IconMark
									icon={HINT_KINDS[hint.kind].icon}
									tone="yellow"
									shape="square"
								/>
								<Title
									text={hint.text}
									size="part"
									element="span"
								/>
							</li>
						))}
					</ul>
				</div>
			)}
			{!drawing && (
				<RoundStamp
					eventName={eventName}
					day={getRoundDay(round)}
					size="l"
				/>
			)}
		</div>
	</div>
);

/**
 * PictionaryPublicScreen is what the audience sees on the "Publieksscherm", on DAC's yellow with the icons of the hint
 * kinds: what to do with the window until it is in full screen, "Raad mee!" with today's drawings between rounds, the
 * round's clock with the drawing as it is made, and the answer once the round ended; never the hints before that. When
 * the game's window closes, a line on top says so.
 */
const PictionaryPublicScreen = ({
	state,
	live,
	now,
	todayDrawings,
	isConnected,
	hasGameLeft,
	isFullScreen,
	onFullScreen,
}: PictionaryPublicScreenProps) => {
	const isWaiting = state.phase === 'waiting';

	return (
		<div
			className="pictionary-public-screen"
			data-colorset="yellow"
		>
			<PublicScreenBar eventName={isWaiting && isFullScreen ? state.eventName : undefined} />
			<main className="pictionary-public-screen-main">
				{isWaiting && !isFullScreen && (
					<PublicScreenSetup
						isConnected={isConnected}
						onFullScreen={onFullScreen}
					/>
				)}
				{isWaiting && isFullScreen && <PublicScreenWaiting todayDrawings={todayDrawings} />}
				{state.phase === 'drawing' && (
					<PublicScreenDrawing
						round={state.round}
						roundSeconds={state.roundSeconds}
						drawing={state.drawing}
						live={live}
						now={now}
					/>
				)}
				{state.phase === 'answer' && (
					<PublicScreenAnswer
						drawing={state.drawing}
						round={state.round}
						eventName={state.eventName}
						drawnHints={state.drawnHints}
					/>
				)}
			</main>
			{hasGameLeft && (
				<p
					className="body is-small pictionary-public-screen-closed"
					// A screen reader says it as soon as it appears.
					role="status"
				>
					<Icon name="eye-off" />
					Het tekenvenster is dicht. Open Anime Pictionary opnieuw in het dashboard.
				</p>
			)}
		</div>
	);
};

export default PictionaryPublicScreen;
