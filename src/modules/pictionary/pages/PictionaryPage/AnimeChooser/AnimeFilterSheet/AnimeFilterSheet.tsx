import { useState } from 'react';

import Button from '@/materials/basics/Button/Button';
import Pill from '@/materials/basics/Pill/Pill';
import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import SegmentedControl from '@/materials/forms/SegmentedControl/SegmentedControl';
import Select from '@/materials/forms/Select/Select';
import type { CatalogAnime } from '@/modules/pictionary/data/animeCatalog';
import type { AnimeFilters, AnimeSeason, AnimeTypeBucket } from '@/modules/pictionary/lib/animeFilters';
import {
	DEFAULT_ANIME_FILTERS,
	findSeason,
	getGenreLabel,
	getSeasonItems,
	getSeasonValue,
	matchesAnimeFilters,
	TYPE_BUCKET_ITEMS,
} from '@/modules/pictionary/lib/animeFilters';

export type AnimeFilterSheetProps = {
	// Whether the sheet is open.
	open: boolean;
	// The filters that apply now; the sheet starts from them.
	filters: AnimeFilters;
	// Every anime the stack can show, to count what the filters leave.
	pool: CatalogAnime[];
	// The seasons to choose from.
	seasons: AnimeSeason[];
	// The genres to choose from, as AniList names them; the sheet shows each in Dutch.
	genres: string[];
	// Called with the chosen filters when "Toon" is pressed.
	onFiltersChange: (filters: AnimeFilters) => void;
	// Called when it closes.
	onClose: () => void;
};

/**
 * AnimeFilterSheet is the sheet with the stack's filters on a phone: the kind, a season and any number of genres. The
 * button counts the anime that are left, and only applies the choice when pressed.
 *
 * The sheet keeps its own choice until "Toon"; the parent mounts it again with each opening, so it starts from the
 * filters that apply.
 */
const AnimeFilterSheet = ({
	open,
	filters,
	pool,
	seasons,
	genres,
	onFiltersChange,
	onClose,
}: AnimeFilterSheetProps) => {
	const [draft, setDraft] = useState(filters);
	const matchCount = pool.filter((anime) => matchesAnimeFilters(anime, draft)).length;

	const handleGenreToggle = (genre: string) => {
		const isChosen = draft.genres.includes(genre);
		const nextGenres = isChosen ? draft.genres.filter((item) => item !== genre) : [...draft.genres, genre];

		setDraft({
			...draft,
			genres: nextGenres,
		});
	};

	const handleConfirm = () => {
		onFiltersChange(draft);
		onClose();
	};

	return (
		<Modal
			open={open}
			title="Filters"
			confirmLabel={`Toon ${matchCount} anime`}
			isConfirmDisabled={matchCount === 0}
			cancelLabel=""
			className="anime-filter-sheet"
			onConfirm={handleConfirm}
			onClose={onClose}
		>
			<Button
				variant="text"
				value="Wissen"
				className="anime-filter-sheet-clear"
				onClick={() => setDraft(DEFAULT_ANIME_FILTERS)}
			/>
			<Field label="Soort">
				<SegmentedControl<AnimeTypeBucket>
					items={TYPE_BUCKET_ITEMS}
					value={draft.typeBucket}
					ariaLabel="Soort"
					onValueChange={(typeBucket) => setDraft({
						...draft,
						typeBucket,
					})}
				/>
			</Field>
			<Field label="Seizoen">
				<Select
					items={getSeasonItems(seasons)}
					value={getSeasonValue(draft.season)}
					ariaLabel="Seizoen"
					onValueChange={(value) => setDraft({
						...draft,
						season: findSeason(seasons, value),
					})}
				/>
			</Field>
			<Field label={draft.genres.length > 0 ? `Genre · ${draft.genres.length} gekozen` : 'Genre'}>
				<div className="anime-filter-sheet-genres">
					{genres.map((genre) => (
						<Pill
							key={genre}
							value={getGenreLabel(genre)}
							isActive={draft.genres.includes(genre)}
							onClick={() => handleGenreToggle(genre)}
						/>
					))}
				</div>
			</Field>
		</Modal>
	);
};

export default AnimeFilterSheet;
