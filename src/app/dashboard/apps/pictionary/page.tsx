'use client';

// 'use client' makes this page run in the browser: the catalog, the round and the settings live on the device.

import { useEffect, useMemo, useRef, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { hasEditAccess } from '@/lib/dashboardModules';
import { loadEvents } from '@/lib/loadEvents';
import type { LoadedEvent } from '@/lib/loadEvents';
import Modal from '@/materials/components/Modal/Modal';
import { notify } from '@/materials/components/Notification/Notification';

import { advanceDeck, buildDeckPool, createDeckState, getStackIds, rewindDeck } from './_data/animeDeck';
import type { DeckState } from './_data/animeDeck';
import { DEFAULT_ANIME_FILTERS, matchesAnimeFilters } from './_data/animeFilters';
import type { AnimeFilters } from './_data/animeFilters';
import { buildHints } from './_data/buildHints';
import type { AnimeHints } from './_data/buildHints';
import { getCharacters, getDisplayTitle, loadAnimeCatalog, loadAnimeCharacters } from './_data/loadAnimeCatalog';
import type { AnimeCatalog, AnimeCharactersFile, CatalogAnime } from './_data/loadAnimeCatalog';
import { loadAnimeDescription } from './_data/loadAnimeDescription';
import { addSavedHints, findAnimeHints, findAnimeWiki, keepHintListOnDevice, loadAnimeHints } from './_data/loadAnimeHints';
import type { AnimeHintEntry, AnimeHintList } from './_data/loadAnimeHints';
import { loadPictionarySettings, savePictionarySettings } from './_data/pictionarySettings';
import type { PictionarySettings } from './_data/pictionarySettings';
import { saveAnimeHints, uploadPickedPictures } from './_data/saveAnimeHints';
import { clearRound, loadRound, saveRound } from './_data/savedRound';
import type { PictionaryRound, RoundAnswer } from './_data/savedRound';
import AnimeChooser from './_parts/AnimeChooser';
import AnimeLibrary from './_parts/AnimeLibrary';
import { downloadDrawing } from './_parts/downloadDrawing';
import HintEditor from './_parts/HintEditor';
import PictionaryBar from './_parts/PictionaryBar';
import type { PublicScreenState } from './_parts/publicScreen';
import { openPublicScreen } from './_parts/publicScreen';
import type { PictionaryDrawing } from './_parts/renderDrawing';
import { EMPTY_DRAWING } from './_parts/renderDrawing';
import RoundDrawing from './_parts/RoundDrawing';
import RoundIntro from './_parts/RoundIntro';
import RoundResult from './_parts/RoundResult';
import SettingsDialog from './_parts/SettingsDialog';
import type { PictionaryEvent } from './_parts/SettingsDialog';
import { usePublicScreen } from './_parts/usePublicScreen';
import './pictionary.scss';

// "Anime Pictionary", at /dashboard/apps/pictionary/: the stage tool where a player picks an anime from a stack or a
// search, draws one of its three hints on paper or on this screen, and the audience guesses which anime it is. It fills
// the screen (dashboardModules.ts). This page loads the anime and their hints, holds which screen shows (choosing, the
// round, or how it ended) and the drawing, keeps the "Publieksscherm" in the other window up to date, and saves the
// hints written in the library.

// A round that ended, for the last screen.
type PictionaryResult = {
	malId: number;
	drawnHints: number[];
	// The seconds it took to guess, or null when nobody guessed it.
	guessedAfterSeconds: number | null;
	// When it ended, for the day in DAC's stamp.
	endedAt: Date;
};

const EVENT_DAY_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	weekday: 'short',
	day: 'numeric',
	month: 'long',
});
const STAMP_DAY_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	weekday: 'long',
	day: 'numeric',
	month: 'long',
	year: 'numeric',
});

// The anime the stack shows with these filters.
const getFilteredPool = (pool: CatalogAnime[], filters: AnimeFilters): CatalogAnime[] => pool.filter((anime) => matchesAnimeFilters(anime, filters));

// The cons that are not over, soonest first, as the settings offer them.
const getPictionaryEvents = (events: LoadedEvent[], now: Date): PictionaryEvent[] => {
	const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
	const endOfToday = new Date(startOfToday.getTime() + 24 * 60 * 60 * 1000);
	const cons = events.filter((loaded) => loaded.event.kind === 'con' && !loaded.isPast);
	const soonestFirst = cons.toSorted((first, second) => first.startsAt.getTime() - second.startsAt.getTime());

	return soonestFirst.map((loaded) => {
		const endsAt = loaded.endsAt ?? loaded.startsAt;

		return {
			id: loaded.event.id,
			name: loaded.event.name,
			label: `${loaded.event.name} · ${EVENT_DAY_FORMAT.format(loaded.startsAt)}`,
			isToday: loaded.startsAt < endOfToday && endsAt >= startOfToday,
		};
	});
};

// The cons the settings offer. Without them the game still runs; the stamp then shows only DAC and the day.
const usePictionaryEvents = (): PictionaryEvent[] => {
	const { own } = useDashboard();
	const [events, setEvents] = useState<PictionaryEvent[]>([]);

	useEffect(() => {
		loadEvents(own.id)
			.then((loaded) => setEvents(getPictionaryEvents(loaded, new Date())))
			.catch(() => undefined);
	}, [own.id]);

	return events;
};

// The description of an anime, with the anime it belongs to, so that of the anime before never shows.
type LoadedDescription = {
	malId: number;
	text: string;
};

// The description of the anime chosen for a round, loaded once it is chosen; null while it loads. Without an answer the
// hint screen shows none: it is extra information, not part of the game.
const useAnimeDescription = (malId: number | undefined): string | null => {
	const [loadedDescription, setLoadedDescription] = useState<LoadedDescription | null>(null);

	useEffect(() => {
		if (malId === undefined) {
			return undefined;
		}

		let isCurrent = true;

		loadAnimeDescription(malId)
			.then((text) => {
				if (isCurrent) {
					setLoadedDescription({
						malId,
						text,
					});
				}
			})
			.catch(() => {
				if (isCurrent) {
					setLoadedDescription({
						malId,
						text: '',
					});
				}
			});

		return () => {
			isCurrent = false;
		};
	}, [malId]);

	return loadedDescription && loadedDescription.malId === malId ? loadedDescription.text : null;
};

const PictionaryPage = () => {
	const { modules } = useDashboard();
	const [catalog, setCatalog] = useState<AnimeCatalog | null>(null);
	const [charactersFile, setCharactersFile] = useState<AnimeCharactersFile | null>(null);
	const [hintList, setHintList] = useState<AnimeHintList | null>(null);
	// How far the anime have loaded, from 0 to 1, and whether loading failed.
	const [loadProgress, setLoadProgress] = useState(0);
	const [hasLoadFailed, setHasLoadFailed] = useState(false);
	const [loadAttempt, setLoadAttempt] = useState(0);
	const [filters, setFilters] = useState(DEFAULT_ANIME_FILTERS);
	const [deck, setDeck] = useState<DeckState | null>(null);
	const [settings, setSettings] = useState<PictionarySettings>(loadPictionarySettings);
	const events = usePictionaryEvents();
	const [round, setRound] = useState<PictionaryRound | null>(loadRound);
	const [result, setResult] = useState<PictionaryResult | null>(null);
	const [isSettingsOpen, setIsSettingsOpen] = useState(false);
	const [isStopOpen, setIsStopOpen] = useState(false);
	const [drawing, setDrawing] = useState<PictionaryDrawing>(EMPTY_DRAWING);
	const [isLibraryOpen, setIsLibraryOpen] = useState(false);
	// The anime whose hints are open in the library, and whether they are being saved.
	const [editedAnime, setEditedAnime] = useState<CatalogAnime | null>(null);
	const [isSavingHints, setIsSavingHints] = useState(false);
	const description = useAnimeDescription(round?.malId);
	// The page's own colours, which the saved picture of a drawing takes.
	const sheetRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		let isCurrent = true;

		Promise.all([loadAnimeCatalog(setLoadProgress), loadAnimeCharacters(), loadAnimeHints()])
			.then(([loadedCatalog, loadedCharacters, loadedHints]) => {
				if (!isCurrent) {
					return;
				}

				setCatalog(loadedCatalog);
				setCharactersFile(loadedCharacters);
				setHintList(loadedHints);
				const pool = buildDeckPool(loadedCatalog, loadedHints);

				setDeck(createDeckState(getFilteredPool(pool, DEFAULT_ANIME_FILTERS)));
			})
			.catch(() => {
				if (isCurrent) {
					setHasLoadFailed(true);
				}
			});

		return () => {
			isCurrent = false;
		};
	}, [loadAttempt]);

	// The stack follows the hints: an anime that gets a hint with a picture in the library joins it the next time the
	// stack fills up.
	const basePool = useMemo(() => (catalog && hintList ? buildDeckPool(catalog, hintList) : []), [catalog, hintList]);
	const filteredPool = useMemo(() => getFilteredPool(basePool, filters), [basePool, filters]);
	const animeById = useMemo(() => new Map(catalog?.data.map((anime) => [anime.mal_id, anime])), [catalog]);
	const currentMalId = result?.malId ?? round?.malId;
	const currentAnime = currentMalId === undefined ? undefined : animeById.get(currentMalId);
	const { hints, words } = useMemo((): AnimeHints => {
		if (!currentAnime || !hintList || !charactersFile) {
			return {
				hints: [],
				words: [],
			};
		}

		const entries = findAnimeHints(hintList, currentAnime, animeById);

		return buildHints(currentAnime, charactersFile, entries);
	}, [currentAnime, hintList, charactersFile, animeById]);
	const wiki = currentAnime && hintList ? findAnimeWiki(hintList, currentAnime, animeById) : null;
	const stackIds = deck ? getStackIds(deck) : [];
	const stackItems = stackIds.flatMap((malId) => animeById.get(malId) ?? []);
	const chosenEvent = events.find((event) => event.id === settings.eventId) ?? events.find((event) => event.isToday);
	const isDrawingOnScreen = settings.drawingPlace === 'screen';
	// Hiding the library protects nothing; the database refuses a save from anyone without edit access to "Apps".
	const canEditHints = hasEditAccess(modules, '/dashboard/apps/');
	const resultDayText = result ? STAMP_DAY_FORMAT.format(result.endedAt) : '';
	// The stamp starts the day with a capital: "Zaterdag 21 november 2026".
	const resultDay = resultDayText.charAt(0).toUpperCase() + resultDayText.slice(1);

	// How the round ended, for the last screen, the "Publieksscherm" and the saved picture. Kept the same object until
	// it changes, because the "Publieksscherm" gets a message with every new state.
	const answer = useMemo((): RoundAnswer | null => {
		if (!result || !currentAnime) {
			return null;
		}

		return {
			title: getDisplayTitle(currentAnime),
			guessedAfterSeconds: result.guessedAfterSeconds,
			eventName: chosenEvent?.name ?? null,
			day: resultDay,
		};
	}, [result, currentAnime, chosenEvent, resultDay]);

	// What the audience sees on the "Publieksscherm"; the line being drawn travels apart, as it changes on every
	// movement.
	const publicScreenState = useMemo<PublicScreenState>(() => {
		const finishedDrawing = {
			aspect: drawing.aspect,
			steps: drawing.steps,
			live: null,
		};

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
	}, [answer, round, drawing.aspect, drawing.steps]);
	const isScreenConnected = usePublicScreen(publicScreenState, drawing.live, isDrawingOnScreen);

	const handleRetry = () => {
		setLoadProgress(0);
		setHasLoadFailed(false);
		setLoadAttempt(loadAttempt + 1);
	};

	const handleSettingsChange = (nextSettings: PictionarySettings) => {
		savePictionarySettings(nextSettings);
		setSettings(nextSettings);
	};

	const handleFiltersChange = (nextFilters: AnimeFilters) => {
		setFilters(nextFilters);
		setDeck(createDeckState(getFilteredPool(basePool, nextFilters)));
	};

	const handleNext = () => setDeck((current) => current && advanceDeck(current, filteredPool));
	const handlePrevious = () => setDeck((current) => current && rewindDeck(current));

	const handleChoose = (anime: CatalogAnime) => {
		const nextRound: PictionaryRound = {
			malId: anime.mal_id,
			drawnHints: [],
			startedAt: null,
			extraSeconds: 0,
			hasNoLimit: false,
		};

		saveRound(nextRound);
		setRound(nextRound);
		setDrawing(EMPTY_DRAWING);
	};

	const handleRoundChange = (nextRound: PictionaryRound) => {
		saveRound(nextRound);
		setRound(nextRound);
	};

	const handleStart = (hintIndex: number | null) => {
		if (round) {
			handleRoundChange({
				...round,
				drawnHints: hintIndex === null ? [] : [hintIndex],
				startedAt: Date.now(),
			});
		}
	};

	// The stack keeps the same anime on top, so the player can choose it again.
	const handleStop = () => {
		clearRound();
		setRound(null);
		setIsStopOpen(false);
	};

	const handleEnd = (guessedAfterSeconds: number | null) => {
		if (!round) {
			return;
		}

		clearRound();
		setResult({
			malId: round.malId,
			drawnHints: round.drawnHints,
			guessedAfterSeconds,
			endedAt: new Date(),
		});
		setRound(null);
	};

	// The next player gets a new anime, unless the last one came from the search.
	const handleNextPlayer = () => {
		const isFromStack = result?.malId === stackItems[0]?.mal_id;

		if (deck && isFromStack) {
			setDeck(advanceDeck(deck, filteredPool));
		}

		setResult(null);
		setDrawing(EMPTY_DRAWING);
	};

	const handleSave = () => {
		if (!answer || !sheetRef.current) {
			return;
		}

		void downloadDrawing(drawing, answer, sheetRef.current);
	};

	// Saves the hints of the anime open in the library, after uploading the pictures picked for them, then shows them in
	// the game and keeps them on the device.
	const handleHintsSave = async (entries: AnimeHintEntry[], wikiHost: string | null, pickedPictures: Map<string, File>) => {
		if (!editedAnime || !hintList) {
			return;
		}

		setIsSavingHints(true);

		let savedEntries: AnimeHintEntry[];

		try {
			savedEntries = await uploadPickedPictures(entries, pickedPictures);
		} catch {
			setIsSavingHints(false);
			notify({
				type: 'error',
				title: 'Het plaatje is niet geüpload. Controleer de wifi en probeer het opnieuw.',
			});
			return;
		}

		try {
			await saveAnimeHints(editedAnime.mal_id, savedEntries, wikiHost);
		} catch {
			setIsSavingHints(false);
			notify({
				type: 'error',
				title: 'De hints zijn niet opgeslagen. Controleer de wifi en probeer het opnieuw.',
			});
			return;
		}

		setIsSavingHints(false);

		const nextHintList = addSavedHints(hintList, editedAnime.mal_id, savedEntries, wikiHost);

		keepHintListOnDevice(nextHintList);
		setHintList(nextHintList);
		setEditedAnime(null);
		notify({ title: `De hints van ${getDisplayTitle(editedAnime)} zijn opgeslagen.` });
	};

	const getBarAction = () => {
		if (result) {
			return {
				ariaLabel: 'Terug naar de stapel',
				onClick: handleNextPlayer,
			};
		}

		if (round && round.startedAt !== null) {
			return {
				ariaLabel: 'Ronde stoppen',
				onClick: () => setIsStopOpen(true),
			};
		}

		if (round) {
			return {
				ariaLabel: 'Terug naar de stapel',
				onClick: handleStop,
			};
		}

		return {
			ariaLabel: 'Terug naar Apps',
			url: '/dashboard/apps/',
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
					isScreenConnected={isScreenConnected}
					onScreenOpen={isDrawingOnScreen ? openPublicScreen : undefined}
					onLibraryOpen={canEditHints && catalog ? () => setIsLibraryOpen(true) : undefined}
					onSettingsOpen={() => setIsSettingsOpen(true)}
				/>
				<main className="pictionary-main">
					{!currentAnime && (
						<AnimeChooser
							catalog={catalog}
							items={stackItems}
							canGoBack={Boolean(deck && deck.position > 0)}
							filters={filters}
							pool={basePool}
							roundSeconds={settings.roundSeconds}
							onFiltersChange={handleFiltersChange}
							onNext={handleNext}
							onPrevious={handlePrevious}
							onChoose={handleChoose}
							catalogLoading={{
								progress: loadProgress,
								isFailed: hasLoadFailed,
								onRetry: handleRetry,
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
							text={description}
							chosenHintIndex={round.drawnHints[0] ?? null}
							roundSeconds={settings.roundSeconds}
							onPick={(hintIndex) => handleRoundChange({
								...round,
								drawnHints: [hintIndex],
							})}
							onStart={handleStart}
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
							drawingPlace={settings.drawingPlace}
							drawing={drawing}
							onDrawingChange={setDrawing}
							onRoundChange={handleRoundChange}
							onEnd={handleEnd}
						/>
					)}
				</main>
			</div>
			<SettingsDialog
				open={isSettingsOpen}
				settings={settings}
				events={events}
				eventId={chosenEvent?.id ?? null}
				onSettingsChange={handleSettingsChange}
				onScreenOpen={openPublicScreen}
				onOpenChange={setIsSettingsOpen}
			/>
			{canEditHints && catalog && hintList && (
				<AnimeLibrary
					open={isLibraryOpen && !editedAnime}
					catalog={catalog}
					animeById={animeById}
					hintList={hintList}
					onChoose={setEditedAnime}
					onOpenChange={setIsLibraryOpen}
				/>
			)}
			{editedAnime && hintList && charactersFile && (
				<HintEditor
					key={editedAnime.mal_id}
					open
					anime={editedAnime}
					entries={hintList.hints[String(editedAnime.mal_id)] ?? null}
					wiki={findAnimeWiki(hintList, editedAnime, animeById)}
					characters={getCharacters(charactersFile, editedAnime.mal_id)}
					imageBase={charactersFile.image_base}
					isSaving={isSavingHints}
					onSave={handleHintsSave}
					onOpenChange={() => setEditedAnime(null)}
				/>
			)}
			<Modal
				open={isStopOpen}
				title="Ronde stoppen?"
				text="De tijd stopt en de hints gaan weer dicht. Je gaat terug naar de stapel, met dezelfde anime bovenop."
				confirmLabel="Stoppen"
				cancelLabel="Doorgaan"
				onConfirm={handleStop}
				onOpenChange={setIsStopOpen}
			/>
		</div>
	);
};

export default PictionaryPage;
