// AnimeResults is the list of anime found for what a player typed, best first, a row each with its cover; Enter opens
// the first. When the anime they mean is of another kind ("Your Name. is een film"), a line above says so with a button
// to look there, and when nothing is found it says what to try.

import type { CatalogAnime } from '@/data/pictionary/animeCatalog';
import { TYPE_BUCKETS } from '@/lib/pictionary/animeFilters';
import type { AnimeTypeBucket } from '@/lib/pictionary/animeFilters';
import { TYPE_NAMES, getDisplayTitle } from '@/lib/pictionary/readAnimeCatalog';
import { SEARCH_TIP } from '@/lib/pictionary/searchAnime';
import Button from '@/materials/basics/Button/Button';
import Title from '@/materials/basics/Title/Title';
import AnimeRow from '@/materials/dashboard/pictionary/AnimeRow/AnimeRow';

export type AnimeResultsProps = {
	// What was typed.
	text: string;
	// The anime found in the chosen kind.
	items: CatalogAnime[];
	// The best match of another kind, when the chosen kind has few; null when there is none.
	otherKindAnime: CatalogAnime | null;
	// The kind searched in.
	typeBucket: AnimeTypeBucket;
	// Called with the anime the player picks.
	onChoose: (anime: CatalogAnime) => void;
	// Searches the same text in another kind.
	onKindChange: (typeBucket: AnimeTypeBucket) => void;
	// Empties the search, back to the stack.
	onClear: () => void;
};

// The kind to look in for an anime of another kind: the first narrow kind that holds its type, otherwise "Alles".
const getTypeBucket = (anime: CatalogAnime): AnimeTypeBucket => {
	const narrowKinds: AnimeTypeBucket[] = ['series', 'film'];
	const kind = narrowKinds.find((typeBucket) => TYPE_BUCKETS[typeBucket].types.includes(anime.type));

	return kind ?? 'all';
};

// The button that looks there: "Toon films", or "Zoek in alles".
const getKindAction = (typeBucket: AnimeTypeBucket): string => {
	if (typeBucket === 'all') {
		return 'Zoek in alles';
	}

	return `Toon ${TYPE_BUCKETS[typeBucket].label.toLowerCase()}`;
};

const AnimeResults = ({
	text,
	items,
	otherKindAnime,
	typeBucket,
	onChoose,
	onKindChange,
	onClear,
}: AnimeResultsProps) => {
	const kindLabel = TYPE_BUCKETS[typeBucket].label;
	const otherTypeBucket = otherKindAnime ? getTypeBucket(otherKindAnime) : null;

	if (items.length === 0 && !otherKindAnime) {
		return (
			<div className="anime-results is-empty">
				<Title
					text={`Niets gevonden voor “${text}”`}
					size={3}
				/>
				<p className="body anime-results-tip">
					{SEARCH_TIP} Je zoekt nu in {kindLabel}.
				</p>
				<div className="anime-results-actions">
					{typeBucket !== 'all' && (
						<Button
							value="Zoek in alles"
							icon="search"
							iconPosition="start"
							onClick={() => onKindChange('all')}
						/>
					)}
					<Button
						variant="outline"
						value="Terug naar de stapel"
						onClick={onClear}
					/>
				</div>
			</div>
		);
	}

	return (
		<div className="anime-results">
			{otherKindAnime && otherTypeBucket && (
				<div className="anime-results-other">
					<p className="body">
						{getDisplayTitle(otherKindAnime)} is {TYPE_NAMES[otherKindAnime.type].inSentence}. Je zoekt nu in {kindLabel}.
					</p>
					<Button
						size="small"
						value={getKindAction(otherTypeBucket)}
						onClick={() => onKindChange(otherTypeBucket)}
					/>
				</div>
			)}
			<div className="anime-results-head">
				<p className="body is-small">
					{items.length > 0 && (
						<>
							<strong>{items.length} anime</strong> voor “{text}”
						</>
					)}
				</p>
				<Button
					variant="text"
					size="small"
					value="Terug naar de stapel"
					icon="arrow-left"
					iconPosition="start"
					onClick={onClear}
				/>
			</div>
			<ul className="anime-results-list">
				{items.map((anime, index) => (
					<AnimeRow
						key={anime.mal_id}
						anime={anime}
						isEnterTarget={index === 0}
						onChoose={onChoose}
					/>
				))}
			</ul>
		</div>
	);
};

export default AnimeResults;
