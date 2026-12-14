// AnimeChooser is the screen where a player chooses what to draw: the stack to browse, or a search that turns the stack
// into the anime it found; above it the search, the kind, the season and the genres (on a phone the search and the
// filters behind two buttons), and beside the stack "Zelf iets bedenken", a round without a card, and the drawings of
// today's rounds. While the anime load it already stands in its own layout, with an empty card in the place of the top
// one, so nothing jumps when they arrive.

import { useDeferredValue, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { flushSync } from 'react-dom';

import type { AnimeCatalogAndHints, CatalogAnime } from '@/data/pictionary/animeCatalog';
import { classNames } from '@/lib/classNames';
import {
	countActiveFilters,
	DEFAULT_ANIME_FILTERS,
	findSeason,
	getAllGenres,
	getAvailableSeasons,
	getGenreLabel,
	getSeasonItems,
	getSeasonValue,
	TYPE_BUCKET_ITEMS,
	TYPE_BUCKETS,
} from '@/lib/pictionary/animeFilters';
import type { AnimeFilters, AnimeTypeBucket } from '@/lib/pictionary/animeFilters';
import { findAnimeHints } from '@/lib/pictionary/findAnimeHints';
import { EMPTY_SEARCH_RESULT, searchAnime } from '@/lib/pictionary/searchAnime';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Shortcut from '@/materials/basics/Shortcut/Shortcut';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import AnimeFilterSheet from '@/materials/dashboard/pictionary/AnimeFilterSheet/AnimeFilterSheet';
import { canDrawAnime } from '@/materials/dashboard/pictionary/AnimePoster/AnimePoster';
import AnimeResults from '@/materials/dashboard/pictionary/AnimeResults/AnimeResults';
import type { FoundAnime } from '@/materials/dashboard/pictionary/AnimeResults/AnimeResults';
import AnimeStack from '@/materials/dashboard/pictionary/AnimeStack/AnimeStack';
import TodayDrawings from '@/materials/dashboard/pictionary/TodayDrawings/TodayDrawings';
import type { TodayDrawing } from '@/materials/dashboard/pictionary/TodayDrawings/TodayDrawings';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import Select from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';

export type AnimeChooserProps = {
	// The anime to choose from and their hand-written hints, or null while they load.
	loaded: AnimeCatalogAndHints | null;
	// Every anime of the catalog by its MAL id, to find the hints a sequel shares with its first season.
	animeById: Map<number, CatalogAnime>;
	// The anime on top of the stack, then the ones behind it; empty while they load or when the filters leave none.
	items: CatalogAnime[];
	// Whether there is a card before the top one.
	canGoBack: boolean;
	// The place of the card on top in the stack, from 1: "Kaart 1 van 412".
	cardNumber: number;
	// How many cards the stack has with the filters.
	cardCount: number;
	// The kind, season and genres the stack and the search are filtered by.
	filters: AnimeFilters;
	// Every anime the stack can show, before the filters.
	pool: CatalogAnime[];
	// Today's rounds on this device, the last one first, for "Vandaag getekend". Defaults to none: no card, while they
	// load or when the device cannot keep them.
	todayDrawings?: TodayDrawing[];
	// Whether the anime did not load: the place of the stack then says so, with a retry. Defaults to false.
	isCatalogFailed?: boolean;
	// Called with the filters after the player changes one.
	onFiltersChange: (filters: AnimeFilters) => void;
	// Moves the stack one card on.
	onNext: () => void;
	// Brings back the card before the top one.
	onPrevious: () => void;
	// Called with the anime the player draws, from the stack or the search.
	onChoose: (anime: CatalogAnime) => void;
	// Starts a round without a card, of an anime the player chooses themselves ("Zelf iets bedenken").
	onOwnIdea: () => void;
	// Loads the anime again after they failed.
	onCatalogRetry: () => void;
};

// The value of "Alles" among the genres.
const ALL_GENRES = 'all';

// The line under "Wat ga je tekenen?": which card of how many is on top, in which kind; while the anime load, that the
// stack is being shuffled.
const getStackStatus = (
	cardNumber: number,
	cardCount: number,
	typeBucket: AnimeTypeBucket,
	isLoading: boolean,
): string | null => {
	if (cardCount > 0) {
		return `Kaart ${cardNumber} van ${new Intl.NumberFormat('nl-NL').format(cardCount)} · ${TYPE_BUCKETS[typeBucket].label}`;
	}

	return isLoading ? 'De stapel wordt geschud' : null;
};

const AnimeChooser = ({
	loaded,
	animeById,
	items,
	canGoBack,
	cardNumber,
	cardCount,
	filters,
	pool,
	todayDrawings,
	isCatalogFailed = false,
	onFiltersChange,
	onNext,
	onPrevious,
	onChoose,
	onOwnIdea,
	onCatalogRetry,
}: AnimeChooserProps) => {
	const [text, setText] = useState('');
	const [isSearchOpen, setIsSearchOpen] = useState(false);
	const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);
	const searchRef = useRef<HTMLInputElement>(null);
	// The search runs in the background on the text typed last, so the field keeps up with every key: until it has run,
	// the results of the text before stay on screen, and before the first one has run the results hold empty covers.
	const searchedText = useDeferredValue(text);
	const catalog = loaded?.catalog ?? null;
	const seasons = useMemo(() => getAvailableSeasons(pool), [pool]);
	const genres = useMemo(() => getAllGenres(pool), [pool]);
	const found = useMemo(() => (catalog ? searchAnime(catalog, searchedText, filters) : EMPTY_SEARCH_RESULT), [catalog, searchedText, filters]);
	const foundItems: FoundAnime[] = found.results.map((anime) => ({
		anime,
		hintCount: loaded ? findAnimeHints(loaded.hintList, anime, animeById)?.length ?? 0 : 0,
	}));
	const filterCount = countActiveFilters(filters);
	// Without anime to show; anime that loaded before stay, also when loading them again fails.
	const hasFailed = isCatalogFailed && !loaded;
	const status = getStackStatus(cardNumber, cardCount, filters.typeBucket, !loaded && !hasFailed);
	const genreItems = [
		{
			value: ALL_GENRES,
			label: 'Alles',
		},
		...genres.map((genre) => ({
			value: genre,
			label: getGenreLabel(genre),
		})),
	];

	// Enter draws the first anime found that can be drawn.
	const handleSearchKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
		const first = foundItems.find((item) => canDrawAnime(item.hintCount));

		if (event.key === 'Enter' && first) {
			onChoose(first.anime);
		}
	};

	// On a phone the search field stands behind a button. It shows and takes the focus in the same tap (flushSync draws
	// it first), because a phone opens its keyboard only for a focus that a tap gives.
	const handleSearchOpen = () => {
		flushSync(() => setIsSearchOpen(true));
		searchRef.current?.focus();
	};

	const handleSearchClose = () => {
		setText('');
		setIsSearchOpen(false);
	};

	const handleKindChange = (typeBucket: AnimeTypeBucket) => onFiltersChange({
		...filters,
		typeBucket,
	});

	return (
		<div className="anime-chooser">
			<div className={classNames('anime-chooser-search', isSearchOpen && 'is-open')}>
				<div className="anime-chooser-query">
					<TextInput
						ref={searchRef}
						icon="search"
						value={text}
						placeholder="Zoek een anime, bijv. aot"
						aria-label="Zoek een anime"
						enterKeyHint="search"
						disabled={!loaded}
						onChange={(event) => setText(event.target.value)}
						onKeyDown={handleSearchKeyDown}
					/>
					{(text || isSearchOpen) && (
						<Button
							variant="secondary"
							size="small"
							icon="close"
							ariaLabel="Zoeken sluiten"
							onClick={handleSearchClose}
						/>
					)}
				</div>
				<SegmentedControl<AnimeTypeBucket>
					items={TYPE_BUCKET_ITEMS}
					value={filters.typeBucket}
					ariaLabel="Soort"
					disabled={!loaded}
					onValueChange={handleKindChange}
				/>
				<Select
					items={getSeasonItems(seasons)}
					value={getSeasonValue(filters.season)}
					ariaLabel="Seizoen"
					disabled={!loaded}
					onValueChange={(value) => onFiltersChange({
						...filters,
						season: findSeason(seasons, value),
					})}
				/>
			</div>
			<SegmentedControl
				items={genreItems}
				value={filters.genres[0] ?? ALL_GENRES}
				ariaLabel="Genre"
				variant="pills"
				disabled={!loaded}
				onValueChange={(value) => onFiltersChange({
					...filters,
					genres: value === ALL_GENRES ? [] : [value],
				})}
			/>
			{text ? (
				<AnimeResults
					text={searchedText}
					items={foundItems}
					otherKindAnime={found.otherKindAnime}
					typeBucket={filters.typeBucket}
					catalogCount={catalog?.data.length ?? 0}
					isSearching={!searchedText}
					onChoose={onChoose}
					onKindChange={handleKindChange}
					onClear={handleSearchClose}
					onOwnIdea={onOwnIdea}
				/>
			) : (
				<Columns>
					<Column
						span={{
							default: 12,
							desktop: 8,
						}}
					>
						<Card
							ariaLabel="Wat ga je tekenen?"
							className="anime-chooser-stack"
						>
							<div className="anime-chooser-head">
								<div className="anime-chooser-title">
									<Title
										text="Wat ga je tekenen?"
										size={3}
										element="h1"
									/>
									{status && <p className="body is-small anime-chooser-status">{status}</p>}
								</div>
								<p className="body is-small anime-chooser-keys">
									<Shortcut value="←" />
									<Shortcut value="→" />
									bladeren
									<Shortcut value="Enter" />
									kiezen
								</p>
								<div className="anime-chooser-tools">
									<Button
										variant="secondary"
										icon="search"
										ariaLabel="Zoeken"
										disabled={!loaded}
										onClick={handleSearchOpen}
									/>
									<span className="anime-chooser-filter">
										<Button
											variant="secondary"
											icon="filter"
											ariaLabel="Filters"
											disabled={!loaded}
											onClick={() => setIsFilterSheetOpen(true)}
										/>
										{filterCount > 0 && <span className="anime-chooser-count">{filterCount}</span>}
									</span>
								</div>
							</div>
							{hasFailed && (
								<EmptyState
									title="De animes laden niet"
									text="Controleer de wifi van de stand en probeer het opnieuw. Wat al geladen was, blijft bewaard."
									icon="rotate"
									action={{
										value: 'Opnieuw',
										icon: 'rotate',
										onClick: onCatalogRetry,
									}}
								/>
							)}
							{loaded && items.length === 0 && (
								<EmptyState
									title="Geen anime met deze filters"
									text="Kies een ander seizoen of minder genres."
									icon="sliders"
									action={{
										value: 'Filters wissen',
										onClick: () => onFiltersChange(DEFAULT_ANIME_FILTERS),
									}}
								/>
							)}
							{!hasFailed && (!loaded || items.length > 0) && (
								<AnimeStack
									items={items}
									canGoBack={canGoBack}
									onNext={onNext}
									onPrevious={onPrevious}
									onChoose={onChoose}
								/>
							)}
							<Button
								variant="text"
								value="Zelf iets bedenken"
								icon="edit"
								iconPosition="start"
								className="anime-chooser-own-idea-link"
								onClick={onOwnIdea}
							/>
						</Card>
					</Column>
					<Column
						span={{
							default: 12,
							desktop: 4,
						}}
						className="anime-chooser-side"
					>
						<Card
							ariaLabel="Zelf iets bedenken"
							className="anime-chooser-own-idea"
						>
							<span className="anime-chooser-own-idea-icon">
								<Icon name="edit" />
							</span>
							<Title
								value="Zelf iets bedenken"
								size="part"
							/>
							<p className="body is-small anime-chooser-own-idea-text">
								Teken een anime die je zelf kiest, zonder kaart en zonder hints. Na de ronde zeg je welke het was.
							</p>
							<Button
								variant="outline"
								value="Teken zonder kaart"
								icon="arrow-right"
								iconPosition="start"
								onClick={onOwnIdea}
							/>
						</Card>
						{todayDrawings && <TodayDrawings items={todayDrawings} />}
					</Column>
				</Columns>
			)}
			{isFilterSheetOpen && (
				<AnimeFilterSheet
					open
					filters={filters}
					pool={pool}
					seasons={seasons}
					genres={genres}
					onFiltersChange={onFiltersChange}
					onClose={() => setIsFilterSheetOpen(false)}
				/>
			)}
		</div>
	);
};

export default AnimeChooser;
