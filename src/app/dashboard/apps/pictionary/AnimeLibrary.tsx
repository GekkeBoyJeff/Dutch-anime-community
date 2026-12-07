'use client';

// 'use client' makes this panel run in the browser: it keeps what was typed and how far the list is shown.

import { useMemo, useState } from 'react';

import Button from '@/materials/basics/Button/Button';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import Modal from '@/materials/components/Modal/Modal';
import TextInput from '@/materials/forms/TextInput/TextInput';

import { DEFAULT_ANIME_FILTERS } from './animeFilters';
import type { AnimeFilters } from './animeFilters';
import AnimeRow from './AnimeRow';
import { findAnimeEntry } from './loadAnimeCatalog';
import type { AnimeCatalog, CatalogAnime } from './loadAnimeCatalog';
import type { AnimeHintList } from './loadAnimeHints';
import { searchAnime } from './searchAnime';

// The library of Anime Pictionary, for whoever may change Apps: the anime that get no hints of ours in the game yet, the
// best known first, and a search through every anime, to give one its hints or change them. The panel stays mounted
// while an anime's hints are open, so what was typed is still there after saving.

export type AnimeLibraryProps = {
	open: boolean;
	catalog: AnimeCatalog;
	// Every anime of the catalog by its MAL id, to follow a sequel to its first season.
	animeById: Map<number, CatalogAnime>;
	hintList: AnimeHintList;
	// Opens an anime to write its hints.
	onChoose: (anime: CatalogAnime) => void;
	onOpenChange: (open: boolean) => void;
};

// How many anime without hints show at first, and how many more each "Meer laden" adds.
const PAGE_SIZE = 40;

// The library searches every kind of anime.
const SEARCH_FILTERS: AnimeFilters = {
	...DEFAULT_ANIME_FILTERS,
	typeBucket: 'all',
};

const AnimeLibrary = ({
	open,
	catalog,
	animeById,
	hintList,
	onChoose,
	onOpenChange,
}: AnimeLibraryProps) => {
	const [text, setText] = useState('');
	const [shownCount, setShownCount] = useState(PAGE_SIZE);
	// The catalog is ordered best known first, and a sequel without hints of its own takes those of its first season.
	const withoutHints = useMemo(
		() => catalog.data.filter((anime) => findAnimeEntry(hintList.hints, hintList.aliases, anime, animeById) === null),
		[catalog, hintList, animeById],
	);
	const found = useMemo(() => searchAnime(catalog, text, SEARCH_FILTERS).results, [catalog, text]);
	const isSearching = text.trim() !== '';
	const items = isSearching ? found : withoutHints.slice(0, shownCount);

	return (
		<Modal
			open={open}
			title="Bibliotheek"
			text={`${withoutHints.length.toLocaleString('nl-NL')} anime krijgen nog geen eigen hints; de bekendste staan bovenaan. Zoek om de hints van een anime aan te passen.`}
			isDrawer
			confirmLabel="Klaar"
			cancelLabel=""
			className="anime-library"
			onConfirm={() => onOpenChange(false)}
			onOpenChange={onOpenChange}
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
					text="Probeer de Engelse of de Japanse titel, of een afkorting zoals aot of jjk."
					icon="search"
				/>
			)}
			{!isSearching && shownCount < withoutHints.length && (
				<Button
					variant="outline"
					value="Meer laden"
					onClick={() => setShownCount(shownCount + PAGE_SIZE)}
				/>
			)}
		</Modal>
	);
};

export default AnimeLibrary;
