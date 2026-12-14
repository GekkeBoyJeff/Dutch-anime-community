'use client';

// PictionaryPage is "Anime Pictionary", at /dashboard/apps/pictionary/: the stage tool where a player picks an anime
// from a stack or a search, or an idea of their own without a card, draws one of its three hints on paper or on this
// screen, and the audience guesses which anime it is. It fills the screen (dashboardModules.ts). This page loads the
// anime and their hints, holds which screen shows (choosing, the round, or how it ended) and the drawing, and keeps the
// "Publieksscherm" in the other window up to date; each round that ends goes into today's rounds on this device, and
// the library saves the hints written in it.

import { useQuery } from '@tanstack/react-query';
import { useMemo, useRef, useState } from 'react';

import { useAnimeCatalogAndHints } from '@/data/pictionary/animeCatalog';
import type { AnimeCatalog, AnimeCatalogAndHints, CatalogAnime } from '@/data/pictionary/animeCatalog';
import { useSaveAnimeHints } from '@/data/pictionary/animeHints';
import type { AnimeHint, AnimeHintList } from '@/data/pictionary/animeHints';
import { pictionaryEventsQuery } from '@/data/pictionary/pictionaryEvents';
import { todayRoundsQuery, useAddTodayRound, useNameTodayRound } from '@/data/pictionary/todayRounds';
import { useAnimeStack } from '@/hooks/pictionary/useAnimeStack';
import { usePictionaryRound } from '@/hooks/pictionary/usePictionaryRound';
import type { PictionaryResult } from '@/hooks/pictionary/usePictionaryRound';
import { useSendPublicScreen } from '@/hooks/pictionary/useSendPublicScreen';
import { useDashboard } from '@/hooks/useDashboard';
import { DASHBOARD_URL, hasEditAccess } from '@/lib/dashboardModules';
import { formatDate } from '@/lib/formatDates';
import { downloadDrawing } from '@/lib/pictionary/downloadDrawing';
import { findAnimeHints } from '@/lib/pictionary/findAnimeHints';
import type { RoundAnswer } from '@/lib/pictionary/formatRoundOutcome';
import { loadPictionarySettings, savePictionarySettings } from '@/lib/pictionary/pictionarySettings';
import type { PictionarySettings } from '@/lib/pictionary/pictionarySettings';
import type { PublicScreenState } from '@/lib/pictionary/publicScreen';
import { openPublicScreen } from '@/lib/pictionary/publicScreen';
import { getDisplayTitle } from '@/lib/pictionary/readAnimeCatalog';
import type { PictionaryDrawing } from '@/lib/pictionary/renderDrawing';
import { ADD_SECONDS, addSeconds, formatRoundTime, getRoundClock, OWN_IDEA_TITLE } from '@/lib/pictionary/savedRound';
import type { PictionaryRound } from '@/lib/pictionary/savedRound';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Modal from '@/materials/components/Modal/Modal';
import AnimeChooser from '@/materials/dashboard/pictionary/AnimeChooser/AnimeChooser';
import AnimeLibrary from '@/materials/dashboard/pictionary/AnimeLibrary/AnimeLibrary';
import HintEditor from '@/materials/dashboard/pictionary/HintEditor/HintEditor';
import PictionaryBar from '@/materials/dashboard/pictionary/PictionaryBar/PictionaryBar';
import type { PublicScreenStatus } from '@/materials/dashboard/pictionary/PictionaryBar/PictionaryBar';
import PictionarySettingsDialog from '@/materials/dashboard/pictionary/PictionarySettingsDialog/PictionarySettingsDialog';
import RoundDrawing from '@/materials/dashboard/pictionary/RoundDrawing/RoundDrawing';
import RoundResult from '@/materials/dashboard/pictionary/RoundResult/RoundResult';
import type { ToolBarClock } from '@/materials/dashboard/ToolBar/ToolBar';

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
	const dayText = formatDate(result.endedAt, 'weekdayDayWithYear');

	return {
		title: getRoundTitle(anime),
		guessedAfterSeconds: result.guessedAfterSeconds,
		eventName,
		day: dayText.charAt(0).toUpperCase() + dayText.slice(1),
	};
};

// What the audience sees on the "Publieksscherm": the answer once the round ended, the drawing while the time runs,
// and otherwise the wait for the next round. It gets the drawing without the line being drawn, which travels apart.
const buildPublicScreenState = (answer: RoundAnswer | null, round: PictionaryRound | null, finishedDrawing: PictionaryDrawing): PublicScreenState => {
	if (answer) {
		return {
			phase: 'answer',
			drawing: finishedDrawing,
			answer,
		};
	}

	if (round && round.startedAt !== null) {
		return {
			phase: 'drawing',
			drawing: finishedDrawing,
		};
	}

	return { phase: 'waiting' };
};

// What the pill in the bar says about the "Publieksscherm": nothing while the game sends it nothing (drawing on
// paper), whether one answers, and once it does, what it shows: the wait between rounds or for the chosen round's
// time, the drawing, or the answer.
const getScreenStatus = (
	isSending: boolean,
	isConnected: boolean,
	screenState: PublicScreenState,
	round: PictionaryRound | null,
): PublicScreenStatus | undefined => {
	if (!isSending) {
		return undefined;
	}

	if (!isConnected) {
		return 'closed';
	}

	if (screenState.phase === 'answer') {
		return 'answer';
	}

	if (screenState.phase === 'drawing') {
		return 'drawing';
	}

	return round ? 'chosen' : 'connected';
};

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

type PictionaryLibraryProps = {
	// Whether the library is open.
	open: boolean;
	// Every anime, to list and to search.
	catalog: AnimeCatalog;
	// Every anime of the catalog by its MAL id.
	animeById: Map<number, CatalogAnime>;
	// The hand-written hints of every anime.
	hintList: AnimeHintList;
	// Called when the library closes.
	onClose: () => void;
};

// The library, and over it the hints of the anime opened in it, which it saves (useSaveAnimeHints): the game and the
// stack show them at once.
const PictionaryLibrary = ({
	open,
	catalog,
	animeById,
	hintList,
	onClose,
}: PictionaryLibraryProps) => {
	// The anime whose hints are open.
	const [editedAnime, setEditedAnime] = useState<CatalogAnime | null>(null);
	const saveHints = useSaveAnimeHints();

	const handleHintsSave = (hints: AnimeHint[]) => {
		if (!editedAnime) {
			return;
		}

		saveHints.mutate({
			anime: editedAnime,
			hints,
		}, { onSuccess: () => setEditedAnime(null) });
	};

	return (
		<>
			<AnimeLibrary
				open={open && !editedAnime}
				catalog={catalog}
				animeById={animeById}
				hintList={hintList}
				onChoose={setEditedAnime}
				onClose={onClose}
			/>
			{editedAnime && (
				<HintEditor
					key={editedAnime.mal_id}
					open
					anime={editedAnime}
					hints={hintList.hints[String(editedAnime.mal_id)] ?? null}
					isPending={saveHints.isPending}
					onConfirm={handleHintsSave}
					onClose={() => setEditedAnime(null)}
				/>
			)}
		</>
	);
};

const PictionaryPage = () => {
	const { modules } = useDashboard();
	const catalogAndHints = useAnimeCatalogAndHints();
	const loaded = catalogAndHints.data;
	const animeById = useMemo(() => new Map(loaded?.catalog.data.map((anime) => [anime.mal_id, anime])), [loaded?.catalog]);
	const stack = useAnimeStack(loaded, animeById);
	const { settings, events, chosenEvent, changeSettings } = usePictionarySettings();
	const todayRounds = useQuery(todayRoundsQuery());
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
	const [isLibraryOpen, setIsLibraryOpen] = useState(false);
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
	// Hiding the library protects nothing; the database refuses a save from anyone without edit access to "Apps".
	const canEditHints = hasEditAccess(modules, 'apps');

	// Both kept the same object until they change, because the "Publieksscherm" gets a message with every new state; the
	// line being drawn is left out, as it changes on every movement.
	const answer = useMemo(
		() => (result ? buildRoundAnswer(result, currentAnime, chosenEvent?.name ?? null) : null),
		[result, currentAnime, chosenEvent],
	);
	const publicScreenState = useMemo(() => buildPublicScreenState(answer, round, {
		aspect: drawing.aspect,
		steps: drawing.steps,
		live: null,
	}), [answer, round, drawing.aspect, drawing.steps]);
	const isScreenConnected = useSendPublicScreen(publicScreenState, drawing.live, isDrawingOnScreen);
	const isRoundStarted = round !== null && round.startedAt !== null;

	const handleStopAsk = () => {
		setStopText(getStopText(cardAnime));
		setIsStopOpen(true);
	};

	const handleStop = () => {
		stop();
		setIsStopOpen(false);
	};

	// The round that ends goes into today's rounds on this device, with a small picture of the drawing made on this
	// screen or, drawn on paper, the anime's cover; "Vandaag getekend" beside the stack shows it at once. A round without
	// a card whose anime is not named goes in as "Zelf bedacht".
	const handleEnd = (guessedAfterSeconds: number | null) => {
		if (round) {
			saveTodayRound.mutate({
				malId: currentAnime?.mal_id ?? null,
				title: getRoundTitle(currentAnime),
				guessedAfterSeconds,
				drawing: isDrawingOnScreen ? drawing : null,
				picture: currentAnime?.picture ?? null,
				endedAt: new Date(),
			});
		}

		end(guessedAfterSeconds);
	};

	// The anime of a round without a card, named on the last screen: the answer on the "Publieksscherm" shows it, and
	// today's round that was just kept takes its title and cover.
	const handleResultAnimeChange = (anime: CatalogAnime) => {
		const keptRound = saveTodayRound.data?.[0];

		nameResultAnime(anime.mal_id);

		if (keptRound) {
			nameTodayRound.mutate({
				number: keptRound.number,
				malId: anime.mal_id,
				title: getDisplayTitle(anime),
				picture: anime.picture,
			});
		}
	};

	// "Andere anime" before the time starts: the anime goes back in the stack, and the next card takes its place; one
	// that came from the search takes the card on top. With no other card, back to the stack.
	const handleSkip = () => {
		const isFromStack = round?.malId === stack.items[0]?.mal_id;
		const nextAnime = isFromStack ? stack.items[1] : stack.items[0];

		if (isFromStack) {
			stack.next();
		}

		if (nextAnime) {
			choose(nextAnime);
			return;
		}

		stop();
	};

	// The next player gets a new anime, unless the last one came from the search or was an idea of the player's own.
	const handleNextPlayer = () => {
		const isFromStack = result !== null && !result.isOwnIdea && result.malId === stack.items[0]?.mal_id;

		if (isFromStack) {
			stack.next();
		}

		clearResult();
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
				icon: 'arrow-left',
				ariaLabel: 'Terug naar Anime Pictionary',
				onClick: handleNextPlayer,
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
		<div className="pictionary">
			<div
				ref={sheetRef}
				className="pictionary-sheet"
			>
				<PictionaryBar
					action={getBarAction()}
					isRound={Boolean(round ?? result)}
					clock={round && isDrawingOnScreen ? getBarClock(round, settings.roundSeconds, now) : undefined}
					onTimeAdd={round && isRoundStarted && isDrawingOnScreen && !round.hasNoLimit
						? () => changeRound(addSeconds(round, settings.roundSeconds, ADD_SECONDS, Date.now()))
						: undefined}
					screenStatus={getScreenStatus(isDrawingOnScreen, isScreenConnected, publicScreenState, round)}
					onScreenOpen={isDrawingOnScreen ? openPublicScreen : undefined}
					onLibraryOpen={canEditHints && loaded ? () => setIsLibraryOpen(true) : undefined}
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
							anime={currentAnime ?? null}
							catalog={loaded?.catalog ?? null}
							hints={hints}
							drawnHints={result.drawnHints}
							answer={answer}
							drawing={isDrawingOnScreen && drawing.steps.length > 0 ? drawing : null}
							onSave={handleSave}
							onNext={handleNextPlayer}
							onAnimeChange={handleResultAnimeChange}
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
							onStart={start}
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
			{canEditHints && loaded && (
				<PictionaryLibrary
					open={isLibraryOpen}
					catalog={loaded.catalog}
					animeById={animeById}
					hintList={loaded.hintList}
					onClose={() => setIsLibraryOpen(false)}
				/>
			)}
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
