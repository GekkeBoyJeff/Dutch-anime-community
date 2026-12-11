'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

import { loadEvents } from '@/data/events/events';
import type { LoadedEvent } from '@/data/events/events';
import { loadAnimeCatalog, loadAnimeCharacters } from '@/data/pictionary/animeCatalog';
import type { AnimeCatalog, AnimeCharactersFile, CatalogAnime } from '@/data/pictionary/animeCatalog';
import { keepHintListOnDevice, loadAnimeHints } from '@/data/pictionary/animeHints';
import type { AnimeHintEntry, AnimeHintList } from '@/data/pictionary/animeHints';
import { loadAnimeDescription } from '@/data/pictionary/loadAnimeDescription';
import { saveAnimeHints, uploadPickedPictures } from '@/data/pictionary/saveAnimeHints';
import { useSendPublicScreen } from '@/hooks/pictionary/useSendPublicScreen';
import { useDashboard } from '@/hooks/useDashboard';
import { APPS_URL, hasEditAccess } from '@/lib/dashboardModules';
import { formatDate } from '@/lib/formatDates';
import { notify } from '@/lib/notify';
import { advanceDeck, buildDeckPool, createDeckState, getStackIds, rewindDeck } from '@/lib/pictionary/animeDeck';
import type { DeckState } from '@/lib/pictionary/animeDeck';
import { DEFAULT_ANIME_FILTERS, matchesAnimeFilters } from '@/lib/pictionary/animeFilters';
import type { AnimeFilters } from '@/lib/pictionary/animeFilters';
import { buildHints } from '@/lib/pictionary/buildHints';
import type { AnimeHints } from '@/lib/pictionary/buildHints';
import { downloadDrawing } from '@/lib/pictionary/downloadDrawing';
import { addSavedHints, findAnimeHints, findAnimeWiki } from '@/lib/pictionary/findAnimeHints';
import { loadPictionarySettings, savePictionarySettings } from '@/lib/pictionary/pictionarySettings';
import type { PictionarySettings } from '@/lib/pictionary/pictionarySettings';
import type { PublicScreenState } from '@/lib/pictionary/publicScreen';
import { openPublicScreen } from '@/lib/pictionary/publicScreen';
import { getCharacters, getDisplayTitle } from '@/lib/pictionary/readAnimeCatalog';
import type { PictionaryDrawing } from '@/lib/pictionary/renderDrawing';
import { EMPTY_DRAWING } from '@/lib/pictionary/renderDrawing';
import { clearRound, loadRound, saveRound } from '@/lib/pictionary/savedRound';
import type { PictionaryRound, RoundAnswer } from '@/lib/pictionary/savedRound';
import Modal from '@/materials/components/Modal/Modal';
import AnimeChooser from '@/materials/dashboard/pictionary/AnimeChooser/AnimeChooser';
import AnimeLibrary from '@/materials/dashboard/pictionary/AnimeLibrary/AnimeLibrary';
import HintEditor from '@/materials/dashboard/pictionary/HintEditor/HintEditor';
import PictionaryBar from '@/materials/dashboard/pictionary/PictionaryBar/PictionaryBar';
import PictionarySettingsDialog from '@/materials/dashboard/pictionary/PictionarySettingsDialog/PictionarySettingsDialog';
import type { PictionaryEvent } from '@/materials/dashboard/pictionary/PictionarySettingsDialog/PictionarySettingsDialog';
import RoundDrawing from '@/materials/dashboard/pictionary/RoundDrawing/RoundDrawing';
import RoundIntro from '@/materials/dashboard/pictionary/RoundIntro/RoundIntro';
import RoundResult from '@/materials/dashboard/pictionary/RoundResult/RoundResult';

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
			label: `${loaded.event.name} · ${formatDate(loaded.startsAt, 'shortWeekdayShortDay')}`,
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
type LoadedAnimeDescription = {
	malId: number;
	text: string;
};

// The description of the anime chosen for a round, loaded once it is chosen; null while it loads. Without an answer the
// hint screen shows none: it is extra information, not part of the game.
const useAnimeDescription = (malId: number | undefined): string | null => {
	const [loadedDescription, setLoadedDescription] = useState<LoadedAnimeDescription | null>(null);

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

type PictionaryLibraryProps = {
	// Whether the library is open.
	open: boolean;
	// Every anime, to list and to search.
	catalog: AnimeCatalog;
	// Every anime of the catalog by its MAL id.
	animeById: Map<number, CatalogAnime>;
	// The hand-picked hints of every anime.
	hintList: AnimeHintList;
	// The characters of every anime, for the portraits; null until they have loaded.
	charactersFile: AnimeCharactersFile | null;
	// Called with the hints after a save, so the game shows them at once.
	onHintListChange: (hintList: AnimeHintList) => void;
	// Called when the library closes.
	onClose: () => void;
};

// The library, and over it the hints of the anime opened in it. It saves those hints, after uploading the pictures
// picked for them, then hands them to the game and keeps them on the device.
const PictionaryLibrary = ({
	open,
	catalog,
	animeById,
	hintList,
	charactersFile,
	onHintListChange,
	onClose,
}: PictionaryLibraryProps) => {
	// The anime whose hints are open, and whether they are being saved.
	const [editedAnime, setEditedAnime] = useState<CatalogAnime | null>(null);
	const [isSavingHints, setIsSavingHints] = useState(false);

	const handleHintsSave = async (entries: AnimeHintEntry[], wikiHost: string | null, pickedPictures: Map<string, File>) => {
		if (!editedAnime) {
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
			await saveAnimeHints(editedAnime.mal_id, savedEntries, wikiHost, hintList.hints[String(editedAnime.mal_id)] ?? []);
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
		onHintListChange(nextHintList);
		setEditedAnime(null);
		notify({ title: `De hints van ${getDisplayTitle(editedAnime)} zijn opgeslagen.` });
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
			{editedAnime && charactersFile && (
				<HintEditor
					key={editedAnime.mal_id}
					open
					anime={editedAnime}
					entries={hintList.hints[String(editedAnime.mal_id)] ?? null}
					wiki={findAnimeWiki(hintList, editedAnime, animeById)}
					characters={getCharacters(charactersFile, editedAnime.mal_id)}
					imageBase={charactersFile.image_base}
					isPending={isSavingHints}
					onConfirm={handleHintsSave}
					onClose={() => setEditedAnime(null)}
				/>
			)}
		</>
	);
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
			url: APPS_URL,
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
			<PictionarySettingsDialog
				open={isSettingsOpen}
				settings={settings}
				events={events}
				eventId={chosenEvent?.id ?? null}
				onSettingsChange={handleSettingsChange}
				onScreenOpen={openPublicScreen}
				onClose={() => setIsSettingsOpen(false)}
			/>
			{canEditHints && catalog && hintList && (
				<PictionaryLibrary
					open={isLibraryOpen}
					catalog={catalog}
					animeById={animeById}
					hintList={hintList}
					charactersFile={charactersFile}
					onHintListChange={setHintList}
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
