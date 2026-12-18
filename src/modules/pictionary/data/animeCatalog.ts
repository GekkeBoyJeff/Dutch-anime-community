// Anime Pictionary's anime catalog, and what the game waits for before it starts: the catalog and the hints. The
// catalog is a static file, public/apps/pictionary/anime-catalog.json, made by `npm run pictionary`
// (scripts/buildPictionaryCatalog.mjs); the service worker keeps a copy on the device (src/sw.ts), so a failing network
// at a convention still serves it. The hand-written hints live in the database (animeHints.ts), by the same MAL id.

import { queryOptions, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { combineQueries } from '@/lib/combineQueries';
import { animeHintsQuery } from '@/modules/pictionary/data/animeHints';
import type { AnimeHintList } from '@/modules/pictionary/data/animeHints';

const CATALOG_URL = '/apps/pictionary/anime-catalog.json';

// TV and ONA are series, MOVIE a film; OVA and SPECIAL are extras.
export type AnimeType = 'TV' | 'ONA' | 'MOVIE' | 'OVA' | 'SPECIAL';

export type AnimeStatus = 'FINISHED' | 'ONGOING' | 'UPCOMING' | 'UNKNOWN';

// UNDEFINED is the catalog's marker for an anime whose season is not known yet.
export type AnimeSeasonName = 'WINTER' | 'SPRING' | 'SUMMER' | 'FALL' | 'UNDEFINED';

// The anime an entry continues, with its number of AniList users.
type AnimePrequel = {
	mal_id: number;
	popularity: number;
};

// One anime in the catalog, as the file holds it.
export type CatalogAnime = {
	// The MyAnimeList id, the key of an anime everywhere in the game.
	mal_id: number;
	// The main title, usually romaji ("Shingeki no Kyojin").
	title: string;
	// AniList's English title ("Attack on Titan"), or null.
	title_english: string | null;
	// Other titles in Latin script, shortest first ("AoT").
	synonyms: string[];
	type: AnimeType;
	episodes: number | null;
	status: AnimeStatus;
	year: number | null;
	season: AnimeSeasonName | null;
	// The cover picture's address.
	picture: string | null;
	// The cover's main colour, to show while the cover loads.
	color: string | null;
	// AniList's genres, in English ("Action").
	genres: string[];
	// How many AniList users track the anime.
	popularity: number | null;
	prequel: AnimePrequel | null;
};

export type AnimeCatalog = {
	// Every anime, the best known first (the script sorts them by popularity).
	data: CatalogAnime[];
};

// What the game starts with: every anime and their hand-written hints.
export type AnimeCatalogAndHints = {
	catalog: AnimeCatalog;
	hintList: AnimeHintList;
};

const fetchFile = async (url: string): Promise<Response> => {
	const response = await fetch(url);

	if (!response.ok) {
		throw new Error(`Could not load ${url}: HTTP ${response.status}`);
	}

	return response;
};

const loadCatalogFile = async (): Promise<AnimeCatalog> => {
	const response = await fetchFile(CATALOG_URL);

	return await response.json() as AnimeCatalog;
};

// The catalog, which every screen of the game reads. The file never changes during a visit, so it loads once and never
// again by itself (static), and stays for as long as the dashboard is open (gcTime), so opening the game again does not
// wait for it. It is also tried without a network (offlineFirst), because the service worker answers from its copy.
export const animeCatalogQuery = () => queryOptions({
	queryKey: ['pictionary', 'catalog'],
	queryFn: loadCatalogFile,
	staleTime: 'static',
	gcTime: Infinity,
	networkMode: 'offlineFirst',
});

// What "Anime Pictionary" starts with: the catalog and the hand-written hints, there once both have loaded, failed as
// soon as one of them failed, with a retry that loads the failed one again; what loaded stays.
export const useAnimeCatalogAndHints = () => {
	const catalog = useQuery(animeCatalogQuery());
	const hintList = useQuery(animeHintsQuery());
	// One object for as long as neither changes, so what the game builds from it is built again only then.
	const loaded = useMemo((): AnimeCatalogAndHints | undefined => catalog.data && hintList.data && {
		catalog: catalog.data,
		hintList: hintList.data,
	}, [catalog.data, hintList.data]);

	return combineQueries([catalog, hintList], loaded);
};
