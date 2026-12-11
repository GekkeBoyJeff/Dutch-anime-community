// AnimeChooser is the screen where a player chooses what to draw: the stack to swipe through, or a search that turns
// the stack into results; above it the kind, season and genre (on a phone in a sheet), and on a large screen the three
// steps of a round. While the anime load it already stands in its own layout, with what it holds in the place of the
// stack, so nothing jumps when they arrive.

import { useMemo, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';

import type { AnimeCatalog, CatalogAnime } from '@/data/pictionary/animeCatalog';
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
} from '@/lib/pictionary/animeFilters';
import type { AnimeFilters, AnimeSeason, AnimeTypeBucket } from '@/lib/pictionary/animeFilters';
import { EMPTY_SEARCH_RESULT, searchAnime } from '@/lib/pictionary/searchAnime';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Title from '@/materials/basics/Title/Title';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import AnimeFilterSheet from '@/materials/dashboard/pictionary/AnimeFilterSheet/AnimeFilterSheet';
import AnimeResults from '@/materials/dashboard/pictionary/AnimeResults/AnimeResults';
import AnimeStack from '@/materials/dashboard/pictionary/AnimeStack/AnimeStack';
import CatalogLoading from '@/materials/dashboard/pictionary/CatalogLoading/CatalogLoading';
import type { CatalogLoadingProps } from '@/materials/dashboard/pictionary/CatalogLoading/CatalogLoading';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import Select from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';

export type AnimeChooserProps = {
	// The anime to choose from, or null while they load.
	catalog: AnimeCatalog | null;
	// The anime on top of the stack, then the ones behind it; empty when the filters leave none.
	items: CatalogAnime[];
	// Whether there is a card before the top one.
	canGoBack: boolean;
	// The kind, season and genres the stack is filtered by.
	filters: AnimeFilters;
	// Every anime the stack can show, before the filters.
	pool: CatalogAnime[];
	// The seconds per round, in the third step.
	roundSeconds: number;
	// Called with the filters after the player changes one.
	onFiltersChange: (filters: AnimeFilters) => void;
	// Moves the stack one card on.
	onNext: () => void;
	// Brings back the card before the top one.
	onPrevious: () => void;
	// Called with the anime the player draws, from the stack or the search.
	onChoose: (anime: CatalogAnime) => void;
	// What shows in the place of the stack while there is no catalog: how far the loading is, or that it failed.
	catalogLoading: CatalogLoadingProps;
};

// The value of "Alle genres" in the genre picker.
const ALL_GENRES = 'all';

type AnimeChooserFiltersProps = {
	// The kind, season and genres the stack is filtered by.
	filters: AnimeFilters;
	// The seasons to choose from.
	seasons: AnimeSeason[];
	// The genres to choose from, as AniList names them.
	genres: string[];
	// Whether the filters wait, while the anime load.
	isDisabled: boolean;
	// Called with the filters after the player changes one.
	onFiltersChange: (filters: AnimeFilters) => void;
};

// The kind, the season and one genre in a row, from a tablet up; a phone has them in AnimeFilterSheet.
const AnimeChooserFilters = ({
	filters,
	seasons,
	genres,
	isDisabled,
	onFiltersChange,
}: AnimeChooserFiltersProps) => {
	const genreItems = [
		{
			value: ALL_GENRES,
			label: 'Alle genres',
		},
		...genres.map((genre) => ({
			value: genre,
			label: getGenreLabel(genre),
		})),
	];

	return (
		<div className="anime-chooser-filters">
			<SegmentedControl<AnimeTypeBucket>
				items={TYPE_BUCKET_ITEMS}
				value={filters.typeBucket}
				ariaLabel="Soort"
				disabled={isDisabled}
				onValueChange={(typeBucket) => onFiltersChange({
					...filters,
					typeBucket,
				})}
			/>
			<Select
				items={getSeasonItems(seasons)}
				value={getSeasonValue(filters.season)}
				size="small"
				ariaLabel="Seizoen"
				disabled={isDisabled}
				onValueChange={(value) => onFiltersChange({
					...filters,
					season: findSeason(seasons, value),
				})}
			/>
			<Select
				items={genreItems}
				value={filters.genres[0] ?? ALL_GENRES}
				size="small"
				ariaLabel="Genre"
				disabled={isDisabled}
				onValueChange={(value) => onFiltersChange({
					...filters,
					genres: value && value !== ALL_GENRES ? [value] : [],
				})}
			/>
		</div>
	);
};

type AnimeChooserStepsProps = {
	// The seconds per round, in the third step.
	roundSeconds: number;
};

// The three steps of a round, numbered, under the search on a desktop.
const AnimeChooserSteps = ({ roundSeconds }: AnimeChooserStepsProps) => {
	const steps = [
		{
			title: 'Kies een anime',
			text: 'Veeg naar rechts om hem te tekenen, naar links voor een andere, of zoek een titel.',
		},
		{
			title: 'Kies een van de drie hints',
			text: 'Die teken je. Het publiek ziet de hints niet.',
		},
		{
			title: `Teken in ${roundSeconds} seconden`,
			text: 'Het publiek raadt de anime. Lukt het niet, teken er een hint bij.',
		},
	];

	return (
		<ol className="anime-chooser-steps">
			{steps.map((step, index) => (
				<li
					key={step.title}
					className="anime-chooser-step"
				>
					<span className="anime-chooser-number">{index + 1}</span>
					<p className="body anime-chooser-step-text">
						<Title
							text={step.title}
							size={4}
							element="strong"
						/>
						<span className="anime-chooser-step-explanation">{step.text}</span>
					</p>
				</li>
			))}
		</ol>
	);
};

const AnimeChooser = ({
	catalog,
	items,
	canGoBack,
	filters,
	pool,
	roundSeconds,
	onFiltersChange,
	onNext,
	onPrevious,
	onChoose,
	catalogLoading,
}: AnimeChooserProps) => {
	const [text, setText] = useState('');
	const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);
	const seasons = useMemo(() => (catalog ? getAvailableSeasons(catalog) : []), [catalog]);
	const genres = useMemo(() => (catalog ? getAllGenres(catalog) : []), [catalog]);
	const found = useMemo(() => (catalog ? searchAnime(catalog, text, filters) : EMPTY_SEARCH_RESULT), [catalog, text, filters]);
	const [top] = items;
	const filterCount = countActiveFilters(filters);

	const handleSearchKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
		const [first] = found.results;

		if (event.key === 'Enter' && first) {
			onChoose(first);
		}
	};

	const handleKindChange = (typeBucket: AnimeTypeBucket) => onFiltersChange({
		...filters,
		typeBucket,
	});

	return (
		<div className="anime-chooser">
			<Columns>
				<Column
					span={{
						default: 12,
						desktop: 5,
					}}
					className="anime-chooser-search"
				>
					<p className="body is-small anime-chooser-eyebrow">Kies een anime</p>
					<Title
						text="Wat ga je tekenen?"
						size={1}
					/>
					<div className="anime-chooser-query">
						<TextInput
							type="search"
							icon="search"
							value={text}
							placeholder="Zoek een anime, bijv. aot"
							aria-label="Zoek een anime"
							disabled={!catalog}
							onChange={(event) => setText(event.target.value)}
							onKeyDown={handleSearchKeyDown}
						/>
						<span className="anime-chooser-filter">
							<Button
								variant="outline"
								icon="sliders"
								ariaLabel="Filters"
								disabled={!catalog}
								onClick={() => setIsFilterSheetOpen(true)}
							/>
							{filterCount > 0 && <span className="anime-chooser-count">{filterCount}</span>}
						</span>
					</div>
					<AnimeChooserFilters
						filters={filters}
						seasons={seasons}
						genres={genres}
						isDisabled={!catalog}
						onFiltersChange={onFiltersChange}
					/>
					<AnimeChooserSteps roundSeconds={roundSeconds} />
				</Column>
				<Column
					span={{
						default: 12,
						desktop: 7,
					}}
					className="anime-chooser-anime"
				>
					{!catalog && (
						<CatalogLoading
							progress={catalogLoading.progress}
							isFailed={catalogLoading.isFailed}
							onRetry={catalogLoading.onRetry}
						/>
					)}
					{text && (
						<AnimeResults
							text={text}
							items={found.results}
							otherKindAnime={found.otherKindAnime}
							typeBucket={filters.typeBucket}
							onChoose={onChoose}
							onKindChange={handleKindChange}
							onClear={() => setText('')}
						/>
					)}
					{!text && top && (
						<AnimeStack
							items={items}
							canGoBack={canGoBack}
							onNext={onNext}
							onPrevious={onPrevious}
							onChoose={onChoose}
						/>
					)}
					{catalog && !text && !top && (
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
				</Column>
			</Columns>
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
