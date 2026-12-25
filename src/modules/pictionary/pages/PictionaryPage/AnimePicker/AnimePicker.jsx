import { useDeferredValue, useMemo, useState } from 'react';

import TextInput from '@/materials/forms/TextInput/TextInput';
import AnimeRow from '@/modules/pictionary/components/AnimeRow/AnimeRow';
import { DEFAULT_ANIME_FILTERS } from '@/modules/pictionary/lib/animeFilters';
import { getDisplayTitle } from '@/modules/pictionary/lib/readAnimeCatalog';
import { searchAnime } from '@/modules/pictionary/lib/searchAnime';

// The most anime the field shows under it, so the panel it stands in keeps its buttons in view.
const SUGGESTION_COUNT = 4;

// Every anime of the catalog, of every kind, season and genre.
const ANY_ANIME = {
	...DEFAULT_ANIME_FILTERS,
	typeBucket: 'all',
};

/**
 * AnimePicker is a field for choosing any anime of Anime Pictionary's catalog by typing: under it stand the anime the
 * search finds, abbreviations and typos included, each as a row with its cover, title and facts, the best match first,
 * which Enter chooses. Once one is chosen the field holds its title, with its row under it.
 */
const AnimePicker = ({
	// Every anime to choose from, or null while they load: the field then finds nothing yet.
	catalog,
	// The anime chosen, or null while none is.
	value,
	// Called with the anime chosen, or with null once the player types again after choosing one.
	onValueChange,
}) => {
	// What the player typed to search; null while the field shows the anime chosen, or nothing yet.
	const [query, setQuery] = useState(null);
	// The search runs in the background on what was typed last, so the field keeps up with every key.
	const searchedQuery = useDeferredValue(query ?? '');
	const found = useMemo(() => {
		if (!catalog) {
			return [];
		}

		return searchAnime(catalog, searchedQuery, ANY_ANIME).results.slice(0, SUGGESTION_COUNT);
	}, [catalog, searchedQuery]);
	const chosen = value ? [value] : [];
	const items = query === null ? chosen : found;

	const handleChoose = (anime) => {
		setQuery(null);
		onValueChange(anime);
	};

	// Typing again means looking for another anime, so the one chosen is let go.
	const handleQueryChange = (typed) => {
		setQuery(typed);

		if (value) {
			onValueChange(null);
		}
	};

	const handleKeyDown = (event) => {
		const [first] = items;

		if (event.key === 'Enter' && first) {
			handleChoose(first);
		}
	};

	return (
		<div className="anime-picker">
			<TextInput
				icon="search"
				value={query ?? (value ? getDisplayTitle(value) : '')}
				placeholder="Zoek een anime"
				enterKeyHint="done"
				onValueChange={handleQueryChange}
				onKeyDown={handleKeyDown}
			/>
			{items.length > 0 && (
				<ul className="anime-picker-list">
					{items.map((anime, index) => (
						<AnimeRow
							key={anime.mal_id}
							anime={anime}
							isEnterTarget={index === 0}
							onChoose={handleChoose}
						/>
					))}
				</ul>
			)}
		</div>
	);
};

export default AnimePicker;
