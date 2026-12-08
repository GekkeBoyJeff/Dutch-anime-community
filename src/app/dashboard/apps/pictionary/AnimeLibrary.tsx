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
import { hasHintPicture } from './buildHints';
import type { AnimeCatalog, CatalogAnime } from './loadAnimeCatalog';
import type { AnimeHintList } from './loadAnimeHints';
import { searchAnime } from './searchAnime';

// The library of Anime Pictionary, for whoever may change "Apps": the anime without a hand-picked hint with a picture
// yet, which the deck leaves out, the best known first, and a search through every anime, to give one its hints or
// change them. The panel stays mounted while an anime's hints are open, so what was typed is still there after saving.

export type AnimeLibraryProps = {
	// Whether the panel is open.
	open: boolean;
	// Every anime, to list and to search.
	catalog: AnimeCatalog;
	// Every anime of the catalog by its MAL id, to follow a sequel to its first season.
	animeById: Map<number, CatalogAnime>;
	// The hand-picked hints, to leave out the anime that already have one with a picture.
	hintList: AnimeHintList;
	// Opens an anime to write its hints.
	onChoose: (anime: CatalogAnime) => void;
	// Called when it opens or closes.
	onOpenChange: (open: boolean) => void;
};

// How many anime without a hint picture show at first, and how many more each "Meer laden" adds.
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
	const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
	// The catalog is ordered best known first.
	const withoutHintPicture = useMemo(
		() => catalog.data.filter((anime) => !hasHintPicture(anime, hintList, animeById)),
		[catalog, hintList, animeById],
	);
	const found = useMemo(() => searchAnime(catalog, text, SEARCH_FILTERS).results, [catalog, text]);
	const isSearching = text.trim() !== '';
	const items = isSearching ? found : withoutHintPicture.slice(0, visibleCount);

	return (
		<Modal
			open={open}
			title="Bibliotheek"
			text={`${withoutHintPicture.length.toLocaleString('nl-NL')} anime hebben nog geen eigen hint met een plaatje; de bekendste staan bovenaan. Zoek om de hints van een anime aan te passen.`}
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
			{!isSearching && visibleCount < withoutHintPicture.length && (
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
