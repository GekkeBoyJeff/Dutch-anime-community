// AnimeLibrary is the library of Anime Pictionary, for whoever may change "Apps": the anime whose hints need work, the
// best known first, and a search through every anime, to give one its hints or change them. First come the anime with
// a hint of more than six words, written before that rule, then those without three hints, which the deck leaves out.
// The panel stays mounted while an anime's hints are open, so what was typed is still there after saving.

import { useMemo, useState } from 'react';

import type { AnimeCatalog, CatalogAnime } from '@/data/pictionary/animeCatalog';
import type { AnimeHintList } from '@/data/pictionary/animeHints';
import { DEFAULT_ANIME_FILTERS } from '@/lib/pictionary/animeFilters';
import type { AnimeFilters } from '@/lib/pictionary/animeFilters';
import { hasAllHints } from '@/lib/pictionary/findAnimeHints';
import { hasTooManyWords } from '@/lib/pictionary/hintShape';
import { SEARCH_TIP, searchAnime } from '@/lib/pictionary/searchAnime';
import Button from '@/materials/basics/Button/Button';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import Modal from '@/materials/components/Modal/Modal';
import AnimeRow from '@/materials/dashboard/pictionary/AnimeRow/AnimeRow';
import TextInput from '@/materials/forms/TextInput/TextInput';

export type AnimeLibraryProps = {
	// Whether the panel is open.
	open: boolean;
	// Every anime, to list and to search.
	catalog: AnimeCatalog;
	// Every anime of the catalog by its MAL id, to follow a sequel to its first season.
	animeById: Map<number, CatalogAnime>;
	// The hand-written hints, to find the anime whose hints need work.
	hintList: AnimeHintList;
	// Opens an anime to write its hints.
	onChoose: (anime: CatalogAnime) => void;
	// Called when it closes.
	onClose: () => void;
};

// How many anime whose hints need work show at first, and how many more each "Meer laden" adds.
const PAGE_SIZE = 40;

// The library searches every kind of anime.
const SEARCH_FILTERS: AnimeFilters = {
	...DEFAULT_ANIME_FILTERS,
	typeBucket: 'all',
};

// What the library says above its list: how many anime have a hint that is too long, which come first, and how many have
// fewer than three hints.
const getLibraryText = (longHintCount: number, withoutAllHintsCount: number): string => {
	const withoutAllHintsText = `${withoutAllHintsCount.toLocaleString('nl-NL')} anime ${withoutAllHintsCount === 1 ? 'heeft' : 'hebben'} nog geen drie hints, de bekendste bovenaan. Zoek om de hints van een anime aan te passen.`;

	if (longHintCount === 0) {
		return withoutAllHintsText;
	}

	const longHintText = longHintCount === 1
		? '1 anime heeft een hint van meer dan zes woorden; die staat helemaal bovenaan.'
		: `${longHintCount.toLocaleString('nl-NL')} anime hebben een hint van meer dan zes woorden; die staan helemaal bovenaan.`;

	return `${longHintText} ${withoutAllHintsText}`;
};

const AnimeLibrary = ({
	open,
	catalog,
	animeById,
	hintList,
	onChoose,
	onClose,
}: AnimeLibraryProps) => {
	const [text, setText] = useState('');
	const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
	// The catalog is ordered best known first. An anime's own hints are the ones its editor changes.
	const withLongHint = useMemo(
		() => catalog.data.filter((anime) => (hintList.hints[String(anime.mal_id)] ?? []).some((hint) => hasTooManyWords(hint.text))),
		[catalog, hintList],
	);
	const needingWork = useMemo(() => {
		const withLongHintIds = new Set(withLongHint.map((anime) => anime.mal_id));
		const withoutAllHints = catalog.data.filter((anime) => !withLongHintIds.has(anime.mal_id) && !hasAllHints(hintList, anime, animeById));

		return [...withLongHint, ...withoutAllHints];
	}, [catalog, hintList, animeById, withLongHint]);
	const found = useMemo(() => searchAnime(catalog, text, SEARCH_FILTERS).results, [catalog, text]);
	const isSearching = text.trim() !== '';
	const items = isSearching ? found : needingWork.slice(0, visibleCount);
	const withoutAllHintsCount = needingWork.length - withLongHint.length;

	return (
		<Modal
			open={open}
			title="Bibliotheek"
			text={getLibraryText(withLongHint.length, withoutAllHintsCount)}
			isDrawer
			confirmLabel="Klaar"
			cancelLabel=""
			className="anime-library"
			onConfirm={onClose}
			onClose={onClose}
		>
			<TextInput
				type="search"
				icon="search"
				value={text}
				placeholder="Zoek een anime, bijv. aot"
				aria-label="Zoek een anime"
				onChange={(event) => setText(event.target.value)}
			/>
			{items.length > 0 && (
				<ul className="anime-library-list">
					{items.map((anime) => (
						<AnimeRow
							key={anime.mal_id}
							anime={anime}
							onChoose={onChoose}
						/>
					))}
				</ul>
			)}
			{isSearching && items.length === 0 && (
				<EmptyState
					title={`Niets gevonden voor “${text}”`}
					text={SEARCH_TIP}
					icon="search"
				/>
			)}
			{!isSearching && visibleCount < needingWork.length && (
				<Button
					variant="outline"
					value="Meer laden"
					onClick={() => setVisibleCount(visibleCount + PAGE_SIZE)}
				/>
			)}
		</Modal>
	);
};

export default AnimeLibrary;
