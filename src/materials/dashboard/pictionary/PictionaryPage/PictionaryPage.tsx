'use client';

// PictionaryPage is "Anime Pictionary", at /dashboard/apps/pictionary/: the stage tool where a player picks an anime
// from a stack or a search, draws one of its three hints on paper or on this screen, and the audience guesses which
// anime it is. It fills the screen (dashboardModules.ts). This page loads the anime and their hints, holds which screen
// shows (choosing, the round, or how it ended) and the drawing, and keeps the "Publieksscherm" in the other window up
// to date; each round that ends goes into today's rounds on this device, and the library saves the hints written in it.

import { useQuery } from '@tanstack/react-query';
import type { UseQueryResult } from '@tanstack/react-query';
import { useMemo, useRef, useState } from 'react';

import { useAnimeCatalogAndHints } from '@/data/pictionary/animeCatalog';
import type { AnimeCatalog, AnimeCatalogAndHints, AnimeCharactersFile, CatalogAnime } from '@/data/pictionary/animeCatalog';
import { animeDescriptionQuery } from '@/data/pictionary/animeDescription';
import { useSaveAnimeHints } from '@/data/pictionary/animeHints';
import type { AnimeHintEntry, AnimeHintList } from '@/data/pictionary/animeHints';
import { pictionaryEventsQuery } from '@/data/pictionary/pictionaryEvents';
import { addTodayRound } from '@/data/pictionary/todayRounds';
import { useAnimeStack } from '@/hooks/pictionary/useAnimeStack';
import { usePictionaryRound } from '@/hooks/pictionary/usePictionaryRound';
import type { PictionaryResult } from '@/hooks/pictionary/usePictionaryRound';
import { useSendPublicScreen } from '@/hooks/pictionary/useSendPublicScreen';
import { useDashboard } from '@/hooks/useDashboard';
import { DASHBOARD_URL, hasEditAccess } from '@/lib/dashboardModules';
import { formatDate } from '@/lib/formatDates';
import { buildHints } from '@/lib/pictionary/buildHints';
import type { AnimeHints } from '@/lib/pictionary/buildHints';
import { downloadDrawing } from '@/lib/pictionary/downloadDrawing';
import { findAnimeHints, findAnimeWiki } from '@/lib/pictionary/findAnimeHints';
import type { RoundAnswer } from '@/lib/pictionary/formatRoundOutcome';
import { loadPictionarySettings, savePictionarySettings } from '@/lib/pictionary/pictionarySettings';
import type { PictionarySettings } from '@/lib/pictionary/pictionarySettings';
import type { PublicScreenState } from '@/lib/pictionary/publicScreen';
import { openPublicScreen } from '@/lib/pictionary/publicScreen';
import { getCharacters, getDisplayTitle } from '@/lib/pictionary/readAnimeCatalog';
import type { PictionaryDrawing } from '@/lib/pictionary/renderDrawing';
import { ADD_SECONDS, addSeconds, formatRoundTime, getRoundClock } from '@/lib/pictionary/savedRound';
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
import RoundIntro from '@/materials/dashboard/pictionary/RoundIntro/RoundIntro';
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

// The hints of the anime on screen, the words beside them, and its wiki; none while no anime is chosen or the game is
// still loading.
const getRoundHints = (
	anime: CatalogAnime | undefined,
	loaded: AnimeCatalogAndHints | undefined,
	animeById: Map<number, CatalogAnime>,
): AnimeHints & { wiki: string | null } => {
	if (!anime || !loaded) {
		return {
			hints: [],
			words: [],
			wiki: null,
		};
	}

	const entries = findAnimeHints(loaded.hintList, anime, animeById);

	return {
		...buildHints(anime, loaded.characters, entries),
		wiki: findAnimeWiki(loaded.hintList, anime, animeById),
	};
};

// The description for the hint screen: null while it loads, and none ('') when AniList gave no answer, because it is
// extra information, not part of the game.
const getDescriptionText = (description: UseQueryResult<string>): string | null => {
	if (description.isError) {
		return '';
	}

	return description.data ?? null;
};

// How the round ended, for the last screen, the "Publieksscherm" and the saved picture. The stamp starts the day with a
// capital: "Zaterdag 21 november 2026".
const buildRoundAnswer = (result: PictionaryResult, anime: CatalogAnime, eventName: string | null): RoundAnswer => {
	const dayText = formatDate(result.endedAt, 'weekdayDayWithYear');

	return {
		title: getDisplayTitle(anime),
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
	// The hand-picked hints of every anime.
	hintList: AnimeHintList;
	// The characters of every anime, for the portraits.
	charactersFile: AnimeCharactersFile;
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
	charactersFile,
	onClose,
}: PictionaryLibraryProps) => {
	// The anime whose hints are open.
	const [editedAnime, setEditedAnime] = useState<CatalogAnime | null>(null);
	const saveHints = useSaveAnimeHints();

	const handleHintsSave = (entries: AnimeHintEntry[], wikiHost: string | null, pickedPictures: Map<string, File>) => {
		if (!editedAnime) {
			return;
		}

		saveHints.mutate({
			anime: editedAnime,
			entries,
			wikiHost,
			pickedPictures,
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
					entries={hintList.hints[String(editedAnime.mal_id)] ?? null}
					wiki={findAnimeWiki(hintList, editedAnime, animeById)}
					characters={getCharacters(charactersFile, editedAnime.mal_id)}
					imageBase={charactersFile.image_base}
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
	const {
		round,
		result,
		drawing,
		now,
		changeDrawing,
		changeRound,
		choose,
		start,
		stop,
		end,
		clearResult,
	} = usePictionaryRound();
	const [isSettingsOpen, setIsSettingsOpen] = useState(false);
	const [isStopOpen, setIsStopOpen] = useState(false);
	const [isLibraryOpen, setIsLibraryOpen] = useState(false);
	const description = useQuery(animeDescriptionQuery(round?.malId));
	// The page's own colours, which the saved picture of a drawing takes.
	const sheetRef = useRef<HTMLDivElement>(null);
	const currentMalId = result?.malId ?? round?.malId;
	const currentAnime = currentMalId === undefined ? undefined : animeById.get(currentMalId);
	const { hints, words, wiki } = useMemo(() => getRoundHints(currentAnime, loaded, animeById), [currentAnime, loaded, animeById]);
	const isDrawingOnScreen = settings.drawingPlace === 'screen';
	// Hiding the library protects nothing; the database refuses a save from anyone without edit access to "Apps".
	const canEditHints = hasEditAccess(modules, 'apps');

	// Both kept the same object until they change, because the "Publieksscherm" gets a message with every new state; the
	// line being drawn is left out, as it changes on every movement.
	const answer = useMemo(
		() => (result && currentAnime ? buildRoundAnswer(result, currentAnime, chosenEvent?.name ?? null) : null),
		[result, currentAnime, chosenEvent],
	);
	const publicScreenState = useMemo(() => buildPublicScreenState(answer, round, {
		aspect: drawing.aspect,
		steps: drawing.steps,
		live: null,
	}), [answer, round, drawing.aspect, drawing.steps]);
	const isScreenConnected = useSendPublicScreen(publicScreenState, drawing.live, isDrawingOnScreen);
	const isRoundStarted = round !== null && round.startedAt !== null;

	const handleStop = () => {
		stop();
		setIsStopOpen(false);
	};

	// The round that ends goes into today's rounds on this device, with a small picture of the drawing made on this
	// screen. They are extra: a device that cannot store them (its storage full or turned off) plays on without them.
	const handleEnd = (guessedAfterSeconds: number | null) => {
		if (round && currentAnime) {
			addTodayRound({
				malId: currentAnime.mal_id,
				title: getDisplayTitle(currentAnime),
				guessedAfterSeconds,
				drawing: isDrawingOnScreen ? drawing : null,
				endedAt: new Date(),
			}).catch(() => undefined);
		}

		end(guessedAfterSeconds);
	};

	// The next player gets a new anime, unless the last one came from the search.
	const handleNextPlayer = () => {
		const isFromStack = result?.malId === stack.items[0]?.mal_id;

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
				onClick: isRoundStarted ? () => setIsStopOpen(true) : handleStop,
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
				data-colorset="white"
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
					{!currentAnime && (
						<AnimeChooser
							catalog={loaded?.catalog ?? null}
							items={stack.items}
							canGoBack={stack.canGoBack}
							filters={stack.filters}
							pool={stack.pool}
							roundSeconds={settings.roundSeconds}
							onFiltersChange={stack.changeFilters}
							onNext={stack.next}
							onPrevious={stack.previous}
							onChoose={choose}
							catalogLoading={{
								progress: catalogAndHints.progress,
								isFailed: catalogAndHints.status === 'error',
								onRetry: catalogAndHints.refetch,
							}}
						/>
					)}
					{currentAnime && result && answer && (
						<RoundResult
							anime={currentAnime}
							hints={hints}
							drawnHints={result.drawnHints}
							answer={answer}
							drawing={isDrawingOnScreen && drawing.steps.length > 0 ? drawing : null}
							onSave={handleSave}
							onNext={handleNextPlayer}
						/>
					)}
					{currentAnime && round && round.startedAt === null && (
						<RoundIntro
							anime={currentAnime}
							hints={hints}
							words={words}
							text={getDescriptionText(description)}
							chosenHintIndex={round.drawnHints[0] ?? null}
							roundSeconds={settings.roundSeconds}
							onPick={(hintIndex) => changeRound({
								...round,
								drawnHints: [hintIndex],
							})}
							onStart={start}
							onBack={handleStop}
						/>
					)}
					{currentAnime && round && round.startedAt !== null && (
						<RoundDrawing
							anime={currentAnime}
							hints={hints}
							round={round}
							wiki={wiki}
							roundSeconds={settings.roundSeconds}
							now={now}
							drawingPlace={settings.drawingPlace}
							drawing={drawing}
							onDrawingChange={changeDrawing}
							onRoundChange={changeRound}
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
					charactersFile={loaded.characters}
					onClose={() => setIsLibraryOpen(false)}
				/>
			)}
			<Modal
				open={isStopOpen}
				title="Ronde stoppen?"
				text="De tijd stopt en de hints gaan weer dicht. Je gaat terug naar de stapel, met dezelfde anime bovenop."
				confirmLabel="Stoppen"
				cancelLabel="Doorgaan"
				onConfirm={handleStop}
				onClose={() => setIsStopOpen(false)}
			/>
		</div>
	);
};

export default PictionaryPage;
