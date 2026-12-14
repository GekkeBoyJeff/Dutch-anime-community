'use client';

// AnimeLibraryPage is the library of Anime Pictionary, at /dashboard/apps/pictionary/bibliotheek/: a full screen of its
// own (dashboardModules.ts) that the game's bar links to. It lists the anime the stack may deal, with how far their own
// hints are, in three groups (without hints, half done, in the stack), to search, order and see as posters or as a
// list; whoever may change "Apps" opens an anime in it to write its hints, which it saves. The choices stand in the
// address, so a reload keeps them, and the "Publieksscherm" stays connected meanwhile, showing the wait between rounds.

import { useSearchParams } from 'next/navigation';
import { useDeferredValue, useMemo, useState } from 'react';

import { useAnimeCatalogAndHints } from '@/data/pictionary/animeCatalog';
import type { AnimeCatalogAndHints, CatalogAnime } from '@/data/pictionary/animeCatalog';
import { useSaveAnimeHints } from '@/data/pictionary/animeHints';
import type { AnimeHint } from '@/data/pictionary/animeHints';
import { useSendPublicScreen } from '@/hooks/pictionary/useSendPublicScreen';
import { useDashboard } from '@/hooks/useDashboard';
import { hasEditAccess } from '@/lib/dashboardModules';
import { isDeckWorthy, isInDeck } from '@/lib/pictionary/animeDeck';
import { DEFAULT_ANIME_FILTERS } from '@/lib/pictionary/animeFilters';
import type { AnimeFilters } from '@/lib/pictionary/animeFilters';
import { PICTIONARY_URL } from '@/lib/pictionary/buildPictionaryUrls';
import { hasTooManyWords } from '@/lib/pictionary/hintShape';
import { loadPictionarySettings } from '@/lib/pictionary/pictionarySettings';
import { getScreenStatus, openPublicScreen } from '@/lib/pictionary/publicScreen';
import type { PublicScreenState } from '@/lib/pictionary/publicScreen';
import { getDisplayTitle } from '@/lib/pictionary/readAnimeCatalog';
import { SEARCH_TIP, searchAnime } from '@/lib/pictionary/searchAnime';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Progress from '@/materials/basics/Progress/Progress';
import Spinner from '@/materials/basics/Spinner/Spinner';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import type { EmptyStateProps } from '@/materials/components/EmptyState/EmptyState';
import AnimeLibraryPoster from '@/materials/dashboard/pictionary/AnimeLibraryPoster/AnimeLibraryPoster';
import { getHintTag } from '@/materials/dashboard/pictionary/AnimePoster/AnimePoster';
import AnimeRow from '@/materials/dashboard/pictionary/AnimeRow/AnimeRow';
import HintEditor from '@/materials/dashboard/pictionary/HintEditor/HintEditor';
import PictionaryBar from '@/materials/dashboard/pictionary/PictionaryBar/PictionaryBar';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import type { SegmentedControlItem } from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import Select from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';

// The groups of the library: the anime without own hints, those with one or two, and those the stack deals.
type AnimeLibraryGroup = 'none' | 'half' | 'done';

// How the library orders its anime: the best known first, or by title.
type AnimeLibrarySort = 'popular' | 'name';

// How the library shows its anime: a grid of posters, or a list of rows.
type AnimeLibraryView = 'grid' | 'list';

// What the library shows, as its address holds it (?groep=…&volgorde=…&weergave=…&zoek=…).
type AnimeLibraryChoices = {
	group: AnimeLibraryGroup;
	sort: AnimeLibrarySort;
	view: AnimeLibraryView;
	// What is searched; empty for every anime.
	text: string;
};

// One anime in the library, with what it shows and is ordered by.
type LibraryAnime = {
	anime: CatalogAnime;
	// Its place among the best known on AniList, from 1: the catalog holds the anime by popularity.
	rank: number;
	// How many of its own hand-written hints it has, from 0 to 3: the ones its hints dialog changes.
	hintCount: number;
	group: AnimeLibraryGroup;
	// Whether one of its own hints has more than six words, written before that rule.
	hasLongHint: boolean;
};

// A choice of the library: its words on the screen, and its value in the address.
type AnimeLibraryOption = {
	label: string;
	address: string;
};

const GROUPS: Record<AnimeLibraryGroup, AnimeLibraryOption> = {
	none: {
		label: 'Nog zonder hints',
		address: 'zonder-hints',
	},
	half: {
		label: 'Half af',
		address: 'half-af',
	},
	done: {
		label: 'In de stapel',
		address: 'in-de-stapel',
	},
};

const SORTS: Record<AnimeLibrarySort, AnimeLibraryOption> = {
	popular: {
		label: 'Bekendste eerst',
		address: 'bekendste',
	},
	name: {
		label: 'Op naam',
		address: 'naam',
	},
};

const VIEWS: Record<AnimeLibraryView, AnimeLibraryOption & { icon: IconName }> = {
	grid: {
		label: 'Raster',
		address: 'raster',
		icon: 'layout-grid',
	},
	list: {
		label: 'Lijst',
		address: 'lijst',
		icon: 'list',
	},
};

const DEFAULT_CHOICES: AnimeLibraryChoices = {
	group: 'none',
	sort: 'popular',
	view: 'grid',
	text: '',
};

// What the library says when a group holds no anime.
const EMPTY_GROUPS: Record<AnimeLibraryGroup, EmptyStateProps> = {
	none: {
		title: 'Elke anime heeft hints',
		text: 'Kijk bij Half af welke anime nog een hint missen.',
		icon: 'book',
	},
	half: {
		title: 'Geen anime half af',
		text: 'Een anime met één of twee hints staat hier, tot hij zijn derde krijgt.',
		icon: 'book',
	},
	done: {
		title: 'Nog geen anime in de stapel',
		text: 'Een anime komt in de stapel zodra hij drie hints heeft.',
		icon: 'book',
	},
};

// The label of an anime with a hint written before the six-word rule, which needs shortening.
const LONG_HINT_TAG: TagProps = {
	value: 'Hint te lang',
	tone: 'yellow',
	icon: 'warning',
};

// The way back in the bar.
const BACK_TO_GAME: ButtonProps = {
	icon: 'arrow-left',
	ariaLabel: 'Terug naar het spel',
	url: PICTIONARY_URL,
};

// What the "Publieksscherm" shows while the library is open: the wait between rounds.
const WAITING_SCREEN: PublicScreenState = { phase: 'waiting' };

// The library searches every kind of anime, and keeps those the stack may deal.
const SEARCH_FILTERS: AnimeFilters = {
	...DEFAULT_ANIME_FILTERS,
	typeBucket: 'all',
};

// How many anime show at first, and how many more each "Meer laden" adds.
const PAGE_SIZE = 60;

const COUNT_FORMAT = new Intl.NumberFormat('nl-NL');

const TITLE_ORDER = new Intl.Collator('nl');

// The key of the choice whose value in the address is `value`, or the fallback for another value or none.
const findChoice = <Choice extends string>(options: Record<Choice, AnimeLibraryOption>, value: string | null, fallback: Choice): Choice => {
	const keys = Object.keys(options) as Choice[];

	return keys.find((key) => options[key].address === value) ?? fallback;
};

const readLibraryChoices = (params: URLSearchParams): AnimeLibraryChoices => ({
	group: findChoice(GROUPS, params.get('groep'), DEFAULT_CHOICES.group),
	sort: findChoice(SORTS, params.get('volgorde'), DEFAULT_CHOICES.sort),
	view: findChoice(VIEWS, params.get('weergave'), DEFAULT_CHOICES.view),
	text: params.get('zoek') ?? '',
});

// Puts the choices in the address without a new step in the history (replaceState, which Next.js follows), leaving
// out the ones at their default, so a reload keeps them.
const writeLibraryChoices = (choices: AnimeLibraryChoices): void => {
	const params = new URLSearchParams(window.location.search);
	const values: [string, string | null][] = [
		['groep', choices.group === DEFAULT_CHOICES.group ? null : GROUPS[choices.group].address],
		['volgorde', choices.sort === DEFAULT_CHOICES.sort ? null : SORTS[choices.sort].address],
		['weergave', choices.view === DEFAULT_CHOICES.view ? null : VIEWS[choices.view].address],
		['zoek', choices.text === '' ? null : choices.text],
	];

	for (const [name, value] of values) {
		if (value === null) {
			params.delete(name);
		} else {
			params.set(name, value);
		}
	}

	const query = params.toString();

	window.history.replaceState(null, '', query === '' ? window.location.pathname : `?${query}`);
};

const getLibraryGroup = (isDealt: boolean, hintCount: number): AnimeLibraryGroup => {
	if (isDealt) {
		return 'done';
	}

	return hintCount === 0 ? 'none' : 'half';
};

// The anime the stack may deal, each with its place, how many own hints it has, whether the stack deals it and whether
// one of its hints needs shortening.
const buildLibraryAnime = ({ catalog, hintList }: AnimeCatalogAndHints): LibraryAnime[] => {
	const now = new Date();
	const animeById = new Map(catalog.data.map((anime) => [anime.mal_id, anime]));
	const items: LibraryAnime[] = [];

	for (const [index, anime] of catalog.data.entries()) {
		if (!isDeckWorthy(anime, now)) {
			continue;
		}

		const ownHints = hintList.hints[String(anime.mal_id)] ?? [];

		items.push({
			anime,
			rank: index + 1,
			hintCount: ownHints.length,
			group: getLibraryGroup(isInDeck(anime, hintList, animeById, now), ownHints.length),
			hasLongHint: ownHints.some((hint) => hasTooManyWords(hint.text)),
		});
	}

	return items;
};

// The anime in the chosen order, those with a hint to shorten first, as they need work first.
const sortLibraryAnime = (items: LibraryAnime[], sort: AnimeLibrarySort): LibraryAnime[] => {
	const sorted = sort === 'name'
		? items.toSorted((first, second) => TITLE_ORDER.compare(getDisplayTitle(first.anime), getDisplayTitle(second.anime)))
		: items.toSorted((first, second) => first.rank - second.rank);

	return [...sorted.filter((item) => item.hasLongHint), ...sorted.filter((item) => !item.hasLongHint)];
};

// How many of these anime each group holds.
const countGroups = (items: LibraryAnime[]): Record<AnimeLibraryGroup, number> => {
	const counts = {
		none: 0,
		half: 0,
		done: 0,
	};

	for (const item of items) {
		counts[item.group] += 1;
	}

	return counts;
};

// What the library says when the chosen group shows no anime: that the group is empty, that what the search found is in
// another group, or that the search found nothing.
const getEmptyState = (group: AnimeLibraryGroup, searchedText: string, foundCount: number): EmptyStateProps => {
	if (searchedText.trim() === '') {
		return EMPTY_GROUPS[group];
	}

	if (foundCount > 0) {
		return {
			title: `Niets voor ‘${searchedText}’ bij ${GROUPS[group].label}`,
			text: 'Wat je zoekt staat in een andere groep; het aantal staat erachter.',
			icon: 'search',
		};
	}

	return {
		title: `Niets gevonden voor ‘${searchedText}’`,
		text: SEARCH_TIP,
		icon: 'search',
	};
};

// What the library says under its title: how many of its anime are in the stack and, when there are any, how many have
// a hint to shorten.
const getLibraryText = (doneCount: number, total: number, longHintCount: number): string => {
	const stackText = `${COUNT_FORMAT.format(doneCount)} van de ${COUNT_FORMAT.format(total)} anime ${doneCount === 1 ? 'staat' : 'staan'} in de stapel. Een anime komt erin zodra hij drie hints heeft.`;

	if (longHintCount === 0) {
		return stackText;
	}

	const longHintText = longHintCount === 1
		? '1 anime heeft een hint van meer dan zes woorden; die staat bovenaan in zijn groep.'
		: `${COUNT_FORMAT.format(longHintCount)} anime hebben een hint van meer dan zes woorden; die staan bovenaan in hun groep.`;

	return `${stackText} ${longHintText}`;
};

type AnimeLibraryHeadProps = {
	// Every anime of the library, or none while they load.
	items: LibraryAnime[];
};

// The title, with under it how many anime are in the stack and how many have a hint to shorten, and beside it how far
// the stack is, as a number and a bar.
const AnimeLibraryHead = ({ items }: AnimeLibraryHeadProps) => {
	const doneCount = items.filter((item) => item.group === 'done').length;
	const longHintCount = items.filter((item) => item.hasLongHint).length;

	return (
		<div className="anime-library-head">
			<div className="anime-library-intro">
				<Title
					text="Bibliotheek"
					size={2}
					element="h1"
				/>
				{items.length > 0 && (
					<p className="body anime-library-text">{getLibraryText(doneCount, items.length, longHintCount)}</p>
				)}
			</div>
			{items.length > 0 && (
				<div className="anime-library-progress">
					<p className="anime-library-count">
						<Title
							text={COUNT_FORMAT.format(doneCount)}
							size={3}
							element="span"
						/>
						<span className="body is-small">in de stapel</span>
					</p>
					<Progress
						value={doneCount}
						max={items.length}
						ariaLabel="Anime in de stapel"
					/>
				</div>
			)}
		</div>
	);
};

type AnimeLibraryToolsProps = {
	// What the library shows now.
	choices: AnimeLibraryChoices;
	// How many anime each group holds, or none while they load.
	counts?: Record<AnimeLibraryGroup, number>;
	// Called with the choices after one changed.
	onChoicesChange: (choices: AnimeLibraryChoices) => void;
};

// The group with its count, the search, the order and grid or list; locked while the anime load.
const AnimeLibraryTools = ({
	choices,
	counts,
	onChoicesChange,
}: AnimeLibraryToolsProps) => {
	const groupItems: SegmentedControlItem<AnimeLibraryGroup>[] = (Object.keys(GROUPS) as AnimeLibraryGroup[]).map((value) => ({
		value,
		label: GROUPS[value].label,
		count: counts?.[value],
	}));
	const sortItems = (Object.keys(SORTS) as AnimeLibrarySort[]).map((value) => ({
		value,
		label: SORTS[value].label,
	}));
	const viewItems: SegmentedControlItem<AnimeLibraryView>[] = (Object.keys(VIEWS) as AnimeLibraryView[]).map((value) => ({
		value,
		label: VIEWS[value].label,
		icon: VIEWS[value].icon,
	}));

	return (
		<div className="anime-library-tools">
			<SegmentedControl<AnimeLibraryGroup>
				items={groupItems}
				value={choices.group}
				ariaLabel="Welke anime"
				disabled={!counts}
				onValueChange={(group) => onChoicesChange({
					...choices,
					group,
				})}
			/>
			<TextInput
				type="search"
				icon="search"
				value={choices.text}
				placeholder="Zoek een anime"
				aria-label="Zoek een anime"
				enterKeyHint="search"
				disabled={!counts}
				onChange={(event) => onChoicesChange({
					...choices,
					text: event.target.value,
				})}
			/>
			<Select
				items={sortItems}
				value={choices.sort}
				ariaLabel="Volgorde"
				disabled={!counts}
				onValueChange={(value) => onChoicesChange({
					...choices,
					sort: value === 'name' ? 'name' : 'popular',
				})}
			/>
			<SegmentedControl<AnimeLibraryView>
				items={viewItems}
				value={choices.view}
				ariaLabel="Weergave"
				disabled={!counts}
				onValueChange={(view) => onChoicesChange({
					...choices,
					view,
				})}
			/>
		</div>
	);
};

type AnimeLibraryItemsProps = {
	// The anime to show, in their order.
	items: LibraryAnime[];
	// Whether they show as posters or as rows.
	view: AnimeLibraryView;
	// Whether the viewer may change the hints: only then does an anime open.
	canEdit: boolean;
	// Called with the anime that is opened.
	onChoose: (anime: CatalogAnime) => void;
};

// The anime as a grid of posters, each at its place on AniList with its hints as dots, or as a list of rows with its
// hints as a label.
const AnimeLibraryItems = ({
	items,
	view,
	canEdit,
	onChoose,
}: AnimeLibraryItemsProps) => {
	if (view === 'list') {
		return (
			<ul className="anime-library-list">
				{items.map((item) => (
					<AnimeRow
						key={item.anime.mal_id}
						anime={item.anime}
						tags={item.hasLongHint ? [getHintTag(item.hintCount), LONG_HINT_TAG] : [getHintTag(item.hintCount)]}
						disabled={!canEdit}
						onChoose={onChoose}
					/>
				))}
			</ul>
		);
	}

	return (
		<ul className="anime-library-grid">
			{items.map((item) => (
				<li key={item.anime.mal_id}>
					<AnimeLibraryPoster
						anime={item.anime}
						rank={item.rank}
						hintCount={item.hintCount}
						tags={item.hasLongHint ? [LONG_HINT_TAG] : []}
						disabled={!canEdit}
						onChoose={onChoose}
					/>
				</li>
			))}
		</ul>
	);
};

const AnimeLibraryPage = () => {
	const searchParams = useSearchParams();
	const { modules } = useDashboard();
	const catalogAndHints = useAnimeCatalogAndHints();
	const loaded = catalogAndHints.data;
	const saveHints = useSaveAnimeHints();
	const [choices, setChoices] = useState(() => readLibraryChoices(searchParams));
	const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
	// The anime whose hints are open.
	const [editedAnime, setEditedAnime] = useState<CatalogAnime | null>(null);
	const [settings] = useState(loadPictionarySettings);
	const isDrawingOnScreen = settings.drawingPlace === 'screen';
	const isScreenConnected = useSendPublicScreen(WAITING_SCREEN, null, isDrawingOnScreen);
	// Locking the anime protects nothing; the database refuses a save from anyone without edit access to "Apps".
	const canEdit = hasEditAccess(modules, 'apps');
	// The search runs in the background on the text typed last, so the field keeps up with every key.
	const searchedText = useDeferredValue(choices.text);
	const libraryAnime = useMemo(() => (loaded ? buildLibraryAnime(loaded) : []), [loaded]);
	// What the search found, in every group, or every anime without a search.
	const found = useMemo(() => {
		if (!loaded || searchedText.trim() === '') {
			return libraryAnime;
		}

		const foundIds = new Set(searchAnime(loaded.catalog, searchedText, SEARCH_FILTERS).results.map((anime) => anime.mal_id));

		return libraryAnime.filter((item) => foundIds.has(item.anime.mal_id));
	}, [loaded, libraryAnime, searchedText]);
	const groupCounts = useMemo(() => countGroups(found), [found]);
	const items = useMemo(
		() => sortLibraryAnime(found.filter((item) => item.group === choices.group), choices.sort),
		[found, choices.group, choices.sort],
	);
	// Without anime to show; anime that loaded before stay, also when loading them again fails.
	const hasFailed = catalogAndHints.status === 'error' && !loaded;

	// Another choice starts again at the first page.
	const changeChoices = (nextChoices: AnimeLibraryChoices) => {
		setChoices(nextChoices);
		writeLibraryChoices(nextChoices);
		setVisibleCount(PAGE_SIZE);
	};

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
		<div className="pictionary-frame anime-library">
			<div className="pictionary-frame-sheet">
				<PictionaryBar
					action={BACK_TO_GAME}
					screenStatus={getScreenStatus(isDrawingOnScreen, isScreenConnected, WAITING_SCREEN, null)}
					onScreenOpen={isDrawingOnScreen ? openPublicScreen : undefined}
				/>
				<main className="anime-library-main">
					<AnimeLibraryHead items={libraryAnime} />
					<AnimeLibraryTools
						choices={choices}
						counts={loaded ? groupCounts : undefined}
						onChoicesChange={changeChoices}
					/>
					{hasFailed && (
						<EmptyState
							title="De animes laden niet"
							text="Controleer de wifi van de stand en probeer het opnieuw. Wat al geladen was, blijft bewaard."
							icon="rotate"
							action={{
								value: 'Opnieuw',
								icon: 'rotate',
								onClick: catalogAndHints.refetch,
							}}
						/>
					)}
					{!loaded && !hasFailed && <Spinner ariaLabel="De bibliotheek laadt" />}
					{loaded && items.length === 0 && <EmptyState {...getEmptyState(choices.group, searchedText, found.length)} />}
					{items.length > 0 && (
						<AnimeLibraryItems
							items={items.slice(0, visibleCount)}
							view={choices.view}
							canEdit={canEdit}
							onChoose={setEditedAnime}
						/>
					)}
					{visibleCount < items.length && (
						<Button
							variant="outline"
							value="Meer laden"
							onClick={() => setVisibleCount(visibleCount + PAGE_SIZE)}
						/>
					)}
				</main>
			</div>
			{editedAnime && loaded && (
				<HintEditor
					key={editedAnime.mal_id}
					open
					anime={editedAnime}
					hints={loaded.hintList.hints[String(editedAnime.mal_id)] ?? null}
					isPending={saveHints.isPending}
					onConfirm={handleHintsSave}
					onClose={() => setEditedAnime(null)}
				/>
			)}
		</div>
	);
};

export default AnimeLibraryPage;
