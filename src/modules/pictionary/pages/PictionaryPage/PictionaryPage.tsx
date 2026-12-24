'use client';

import { useQuery } from '@tanstack/react-query';
import { useMemo, useRef, useState } from 'react';

import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useDashboard } from '@/hooks/useDashboard';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { DASHBOARD_URL, hasEditAccess } from '@/lib/dashboardModules';
import { formatDateTitle, getDutchDay } from '@/lib/formatDates';
import { PICTIONARY_LIBRARY_URL } from '@/lib/urls/buildPictionaryUrls';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Modal from '@/materials/components/Modal/Modal';
import type { ToolBarClock } from '@/materials/dashboard/ToolBar/ToolBar';
import AnimeChooser from '@/modules/pictionary/components/AnimeChooser/AnimeChooser';
import PictionaryBar from '@/modules/pictionary/components/PictionaryBar/PictionaryBar';
import PictionarySettingsDialog from '@/modules/pictionary/components/PictionarySettingsDialog/PictionarySettingsDialog';
import RoundDrawing from '@/modules/pictionary/components/RoundDrawing/RoundDrawing';
import RoundResult from '@/modules/pictionary/components/RoundResult/RoundResult';
import { useAnimeCatalogAndHints } from '@/modules/pictionary/data/animeCatalog';
import type { AnimeCatalogAndHints, CatalogAnime } from '@/modules/pictionary/data/animeCatalog';
import type { AnimeHint } from '@/modules/pictionary/data/animeHints';
import { pictionaryEventsQuery } from '@/modules/pictionary/data/pictionaryEvents';
import { todayRoundsQuery, useAddTodayRound, useNameTodayRound } from '@/modules/pictionary/data/todayRounds';
import { useAnimeStack } from '@/modules/pictionary/hooks/useAnimeStack';
import { usePictionaryRound } from '@/modules/pictionary/hooks/usePictionaryRound';
import type { PictionaryResult } from '@/modules/pictionary/hooks/usePictionaryRound';
import { useSendPublicScreen } from '@/modules/pictionary/hooks/useSendPublicScreen';
import { downloadDrawing } from '@/modules/pictionary/lib/downloadDrawing';
import { findAnimeHints } from '@/modules/pictionary/lib/findAnimeHints';
import type { RoundAnswer } from '@/modules/pictionary/lib/formatRoundOutcome';
import { loadPictionarySettings, savePictionarySettings } from '@/modules/pictionary/lib/pictionarySettings';
import type { PictionarySettings } from '@/modules/pictionary/lib/pictionarySettings';
import type { PublicScreenState } from '@/modules/pictionary/lib/publicScreen';
import { getScreenStatus, openPublicScreen } from '@/modules/pictionary/lib/publicScreen';
import { getDisplayTitle } from '@/modules/pictionary/lib/readAnimeCatalog';
import type { PictionaryDrawing } from '@/modules/pictionary/lib/renderDrawing';
import { ADD_SECONDS, addSeconds, formatRoundTime, getRoundClock, OWN_IDEA_TITLE } from '@/modules/pictionary/lib/savedRound';
import type { PictionaryRound, RoundDrawnTime } from '@/modules/pictionary/lib/savedRound';

// The game's settings on this device, the cons they offer, and the con in DAC's stamp: the one chosen in the settings,
// or else the one that is today.
const usePictionarySettings = () => {
	const [settings, setSettings] = useState<PictionarySettings>(loadPictionarySettings);
	// Without the cons the game still runs; the stamp then shows only DAC and the day.
	const events = useQuery(pictionaryEventsQuery()).data ?? [];
	const chosenEvent = events.find((event) => event.id === settings.eventId) ?? events.find((event) => event.isToday);

	const changeSettings = (nextSettings: PictionarySettings) => {
		savePictionarySettings(nextSettings);
		setSettings(nextSettings);
	};

	return {
		settings,
		events,
		chosenEvent,
		changeSettings,
	};
};

// The hints of the anime on screen; none while no anime is chosen, the game is still loading, or the anime has no hints
// yet.
const getRoundHints = (
	anime: CatalogAnime | undefined,
	loaded: AnimeCatalogAndHints | undefined,
	animeById: Map<number, CatalogAnime>,
): AnimeHint[] => {
	if (!anime || !loaded) {
		return [];
	}

	return findAnimeHints(loaded.hintList, anime, animeById) ?? [];
};

// What a round goes by: its anime's title, or "Zelf bedacht" for a round without a card whose anime is not named.
const getRoundTitle = (anime: CatalogAnime | undefined): string => (anime ? getDisplayTitle(anime) : OWN_IDEA_TITLE);

// What "Ronde stoppen?" says: that the card's anime goes back in the stack, which a round without a card has none of.
const getStopText = (cardAnime: CatalogAnime | undefined): string => {
	const screenText = 'Het publieksscherm laat weer het wachtscherm zien.';

	if (!cardAnime) {
		return `De tijd stopt. ${screenText}`;
	}

	return `De tijd stopt en ${getDisplayTitle(cardAnime)} gaat terug in de stapel. ${screenText}`;
};

// How the round ended, for the last screen, the "Publieksscherm" and the saved picture. The stamp starts the day with a
// capital: "Zaterdag 21 november 2026".
const buildRoundAnswer = (result: PictionaryResult, anime: CatalogAnime | undefined, eventName: string | null): RoundAnswer => {

	return {
		title: getRoundTitle(anime),
		guessedAfterSeconds: result.guessedAfterSeconds,
		eventName,
		day: formatDateTitle(result.endedAt, 'weekdayDayWithYear'),
	};
};

// The hints that were drawn in a round, by their places, the first one opened first; none in a round without a card.
const getDrawnHints = (hints: AnimeHint[], drawnHints: number[]): AnimeHint[] => drawnHints
	.map((index) => hints[index])
	.filter((hint) => hint !== undefined);

// The round's clock as the bar shows it: the whole time in grey before it starts, then the time left with a ring that
// empties, red in the last seconds; without a limit the time drawn so far.
const getBarClock = (round: PictionaryRound, roundSeconds: number, now: number): ToolBarClock => {
	const clock = getRoundClock(round, roundSeconds, now);
	const value = formatRoundTime(clock.seconds);

	if (round.startedAt === null) {
		return {
			value,
			tone: 'waiting',
		};
	}

	return {
		value,
		left: clock.left,
		tone: clock.isEnding ? 'ending' : 'running',
	};
};

/**
 * PictionaryPage is "Anime Pictionary", at /dashboard/apps/pictionary/: the stage tool where a player picks an anime
 * from a stack or a search, or an idea of their own without a card, draws one of its three hints on paper or on this
 * screen, and the audience guesses which anime it is. It fills the screen (dashboardModules.ts). This page loads the
 * anime and their hints, holds which screen shows (choosing, the round, or how it ended) and the drawing, and keeps the
 * "Publieksscherm" in the other window up to date, which opens at the first click; a round is numbered after today's
 * rounds on this device when its time starts, and goes into them when it ends. The bar links to the library, where the
 * hints are written.
 */
const PictionaryPage = () => {
	const { modules } = useDashboard();
	const catalogAndHints = useAnimeCatalogAndHints();
	const loaded = catalogAndHints.data;
	const animeById = useMemo(() => new Map(loaded?.catalog.data.map((anime) => [anime.mal_id, anime])), [loaded?.catalog]);
	const stack = useAnimeStack(loaded, animeById);
	const { settings, events, chosenEvent, changeSettings } = usePictionarySettings();
	// Today's rounds on this device, which the round that ends joins at once; a new day starts empty.
	const todayRounds = useQuery(todayRoundsQuery(getDutchDay(new Date())));
	const todayDrawings = todayRounds.data ?? [];
	const saveTodayRound = useAddTodayRound();
	const {
		round,
		result,
		drawing,
		now,
		changeDrawing,
		changeRound,
		choose,
		chooseOwnIdea,
		start,
		stop,
		end,
		nameResultAnime,
		clearResult,
	} = usePictionaryRound();
	const nameTodayRound = useNameTodayRound();
	const [isSettingsOpen, setIsSettingsOpen] = useState(false);
	const [isStopOpen, setIsStopOpen] = useState(false);
	// The words in "Ronde stoppen?", kept while the dialog fades out, when the round has already gone.
	const [stopText, setStopText] = useState('');
	// The page's own colours, which the saved picture of a drawing takes.
	const sheetRef = useRef<HTMLDivElement>(null);
	const currentRound = result ?? round;
	const currentMalId = currentRound?.malId;
	// The anime on screen: the card's, or the one the player named for a round without a card.
	const currentAnime = typeof currentMalId === 'number' ? animeById.get(currentMalId) : undefined;
	// A round without a card has no hints, also once its anime is named.
	const cardAnime = currentRound?.isOwnIdea ? undefined : currentAnime;
	const hints = useMemo(() => getRoundHints(cardAnime, loaded, animeById), [cardAnime, loaded, animeById]);
	// A round shows once its anime has loaded; a round without a card needs none.
	const isRoundShown = round !== null && (round.isOwnIdea || currentAnime !== undefined);
	const isResultShown = result !== null && (result.isOwnIdea || currentAnime !== undefined);
	const isDrawingOnScreen = settings.drawingPlace === 'screen';
	// Hiding the link to the library protects nothing; the database refuses a save from anyone without edit access to
	// "Apps".
	const canEditHints = hasEditAccess(modules, 'apps');

	const isPhone = useMediaQuery(PHONE_QUERY);
	// Whether the game was clicked since it opened: the first click opens the "Publieksscherm".
	const hasClickedRef = useRef(false);

	// The drawing a round ended with, on the last screen and the "Publieksscherm": the one made on this screen, or none
	// for a round drawn on paper or with nothing drawn, which shows the anime's cover instead.
	const resultDrawing = isDrawingOnScreen && drawing.steps.length > 0 ? drawing : null;

	// Each kept the same object until it changes, because the "Publieksscherm" gets a message with every new state. The
	// drawing made on this screen goes without the line being drawn, which changes on every movement and travels apart;
	// drawn on paper there is none.
	const coverMedia = useMemo(() => (currentAnime?.picture ? { src: currentAnime.picture } : undefined), [currentAnime]);
	const answer = useMemo(
		() => (result ? buildRoundAnswer(result, currentAnime, chosenEvent?.name ?? null) : null),
		[result, currentAnime, chosenEvent],
	);
	const screenDrawing = useMemo((): PictionaryDrawing | null => {
		if (!isDrawingOnScreen) {
			return null;
		}

		return {
			aspect: drawing.aspect,
			steps: drawing.steps,
			live: null,
		};
	}, [isDrawingOnScreen, drawing.aspect, drawing.steps]);
	// The answer once the round ended, with the anime's cover and the hints that were drawn; none before that, so the
	// drawing that changes while the time runs does not change it.
	const screenAnswer = useMemo((): PublicScreenState | null => {
		if (!result || !answer) {
			return null;
		}

		return {
			phase: 'answer',
			drawing: resultDrawing,
			answer,
			media: coverMedia,
			drawnHints: getDrawnHints(hints, result.drawnHints),
		};
	}, [result, answer, resultDrawing, coverMedia, hints]);
	// What the audience sees on the "Publieksscherm": the answer once the round ended; the round while its time runs,
	// whose clock the screen counts itself; and otherwise the wait for the next round, with the event.
	const publicScreenState = useMemo((): PublicScreenState => {
		if (screenAnswer) {
			return screenAnswer;
		}

		if (round && round.startedAt !== null) {
			return {
				phase: 'drawing',
				round,
				roundSeconds: settings.roundSeconds,
				drawing: screenDrawing,
			};
		}

		return {
			phase: 'waiting',
			eventName: chosenEvent?.name,
		};
	}, [screenAnswer, round, settings.roundSeconds, screenDrawing, chosenEvent]);
	const isScreenConnected = useSendPublicScreen(publicScreenState, drawing.live);
	const isRoundStarted = round !== null && round.startedAt !== null;

	// The "Publieksscherm" opens at the first click in the game, because a browser opens a second window only from a
	// click. Not on a phone, which has no beamer beside it, and not when one already answers.
	const handleFirstClick = () => {
		if (hasClickedRef.current) {
			return;
		}

		hasClickedRef.current = true;

		if (!isPhone && !isScreenConnected) {
			openPublicScreen();
		}
	};

	const handleStopAsk = () => {
		setStopText(getStopText(cardAnime));
		setIsStopOpen(true);
	};

	const handleStop = () => {
		stop();
		setIsStopOpen(false);
	};

	// The round gets its number of the day when its time starts: one more than today's rounds.
	const handleStart = () => start(todayDrawings.length + 1);

	// The round that ends goes into today's rounds on this device, with its number, a small picture of the drawing made
	// on this screen or, drawn on paper, the anime's cover; "Vandaag getekend" beside the stack shows it at once. A round
	// without a card whose anime is not named goes in as "Zelf bedacht". A guess took as long as the round was drawn, so
	// one called after the time ran out took the round's time.
	const handleEnd = (isGuessed: boolean, drawnTime: RoundDrawnTime) => {
		const guessedAfterSeconds = isGuessed ? drawnTime.seconds : null;

		if (round && round.number !== null) {
			saveTodayRound.mutate({
				number: round.number,
				malId: currentAnime?.mal_id ?? null,
				title: getRoundTitle(currentAnime),
				guessedAfterSeconds,
				drawing: isDrawingOnScreen ? drawing : null,
				picture: currentAnime?.picture ?? null,
				endedAt: new Date(),
			});
		}

		end(guessedAfterSeconds, drawnTime);
	};

	// The anime of a round without a card, named on the last screen: the answer on the "Publieksscherm" shows it, and
	// the round in today's rounds takes its title and cover.
	const handleResultAnimeName = (anime: CatalogAnime) => {
		if (!result) {
			return;
		}

		nameResultAnime(anime.mal_id);
		nameTodayRound.mutate({
			number: result.number,
			endedAt: result.endedAt,
			malId: anime.mal_id,
			title: getDisplayTitle(anime),
			picture: anime.picture,
		});
	};

	// After an anime is drawn or skipped, the stack moves on when it was the card on top; one that came from the search,
	// and a round without a card, leave the stack as it was. Returns the card on top after that, if there is one.
	const moveStackOn = (malId: number | undefined): CatalogAnime | undefined => {
		const isFromStack = malId !== undefined && malId === stack.items[0]?.mal_id;

		if (!isFromStack) {
			return stack.items[0];
		}

		stack.next();

		return stack.items[1];
	};

	// "Andere anime" before the time starts: the anime goes back in the stack, and the next card takes its place. With no
	// other card, back to the stack.
	const handleSkip = () => {
		const nextAnime = moveStackOn(cardAnime?.mal_id);

		if (nextAnime) {
			choose(nextAnime);
			return;
		}

		stop();
	};

	// "Terug naar het overzicht": back to the stack, with a new card on top when the round drew the card on top.
	const handleOverview = () => {
		moveStackOn(cardAnime?.mal_id);
		clearResult();
	};

	// "Volgende ronde": the next card opens at once; with no other card, back to the stack.
	const handleNextRound = () => {
		const nextAnime = moveStackOn(cardAnime?.mal_id);

		clearResult();

		if (nextAnime) {
			choose(nextAnime);
		}
	};

	const handleSave = () => {
		if (!answer || !sheetRef.current) {
			return;
		}

		void downloadDrawing(drawing, answer, sheetRef.current);
	};

	const getBarAction = (): ButtonProps => {
		if (result) {
			return {
				icon: 'close',
				ariaLabel: 'Terug naar Anime Pictionary',
				onClick: handleOverview,
			};
		}

		// A round whose time runs asks first; before that it has nothing to lose, so it stops at once.
		if (round) {
			return {
				icon: 'close',
				ariaLabel: 'Ronde stoppen',
				onClick: isRoundStarted ? handleStopAsk : handleStop,
			};
		}

		return {
			icon: 'arrow-left',
			ariaLabel: 'Terug naar het dashboard',
			url: DASHBOARD_URL,
		};
	};

	return (
		<div
			className="pictionary-frame pictionary"
			onClickCapture={handleFirstClick}
		>
			<div
				ref={sheetRef}
				className="pictionary-frame-sheet"
			>
				<PictionaryBar
					action={getBarAction()}
					isRound={Boolean(round ?? result)}
					clock={round && isDrawingOnScreen ? getBarClock(round, settings.roundSeconds, now) : undefined}
					onTimeAdd={round && isRoundStarted && isDrawingOnScreen && !round.hasNoLimit
						? () => changeRound(addSeconds(round, settings.roundSeconds, ADD_SECONDS, Date.now()))
						: undefined}
					screenStatus={getScreenStatus(isScreenConnected, publicScreenState, round)}
					onScreenOpen={openPublicScreen}
					libraryUrl={canEditHints ? PICTIONARY_LIBRARY_URL : undefined}
					onSettingsOpen={() => setIsSettingsOpen(true)}
				/>
				<main className="pictionary-main">
					{!isRoundShown && !isResultShown && (
						<AnimeChooser
							loaded={loaded ?? null}
							animeById={animeById}
							items={stack.items}
							canGoBack={stack.canGoBack}
							cardNumber={stack.cardNumber}
							cardCount={stack.cardCount}
							filters={stack.filters}
							pool={stack.pool}
							todayDrawings={todayRounds.data}
							isCatalogFailed={catalogAndHints.status === 'error'}
							onFiltersChange={stack.changeFilters}
							onNext={stack.next}
							onPrevious={stack.previous}
							onChoose={choose}
							onOwnIdea={chooseOwnIdea}
							onCatalogRetry={catalogAndHints.refetch}
						/>
					)}
					{isResultShown && result && answer && (
						<RoundResult
							number={result.number}
							answer={answer}
							drawnSeconds={result.drawnSeconds}
							isTimeUp={result.isTimeUp}
							hints={hints}
							drawnHints={result.drawnHints}
							todayCount={{
								guessed: todayDrawings.filter((todayDrawing) => todayDrawing.guessedAfterSeconds !== null).length,
								played: todayDrawings.length,
							}}
							isOnPublicScreen={isScreenConnected}
							drawing={resultDrawing}
							media={coverMedia}
							catalog={loaded?.catalog ?? null}
							onSave={handleSave}
							onOverview={handleOverview}
							onNext={handleNextRound}
							onAnimeName={result.isOwnIdea && result.malId === null ? handleResultAnimeName : undefined}
						/>
					)}
					{isRoundShown && round && (
						<RoundDrawing
							anime={currentAnime ?? null}
							catalog={loaded?.catalog ?? null}
							hints={hints}
							round={round}
							roundSeconds={settings.roundSeconds}
							now={now}
							drawingPlace={settings.drawingPlace}
							drawing={drawing}
							onDrawingChange={changeDrawing}
							onRoundChange={changeRound}
							onOwnIdea={chooseOwnIdea}
							onStart={handleStart}
							onSkip={handleSkip}
							onEnd={handleEnd}
						/>
					)}
				</main>
			</div>
			<PictionarySettingsDialog
				open={isSettingsOpen}
				settings={settings}
				events={events}
				eventId={chosenEvent?.id ?? null}
				onSettingsChange={changeSettings}
				onScreenOpen={openPublicScreen}
				onClose={() => setIsSettingsOpen(false)}
			/>
			<Modal
				open={isStopOpen}
				title="Ronde stoppen?"
				text={stopText}
				confirmLabel="Ronde stoppen"
				cancelLabel="Verder tekenen"
				onConfirm={handleStop}
				onClose={() => setIsStopOpen(false)}
			/>
		</div>
	);
};

export default PictionaryPage;
