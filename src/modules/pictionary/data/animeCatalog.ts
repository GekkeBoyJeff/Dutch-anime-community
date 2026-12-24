// Anime Pictionary's anime catalog, what the game waits for before it starts (the catalog and the hints), and the short
// list of titles that "Favoriete anime" under "Jij" searches. The catalog is a static file,
// public/apps/pictionary/anime-catalog.json, made by `npm run pictionary` (scripts/buildPictionaryCatalog.mjs); the
// service worker keeps a copy on the device (src/sw.ts), so a failing network at a convention still serves it. The
// hand-written hints live in the database (animeHints.ts), by the same MAL id.

import { queryOptions, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { combineQueries } from '@/data/combineQueries';
import { animeHintsQuery } from '@/modules/pictionary/data/animeHints';
import type { AnimeHintList } from '@/modules/pictionary/data/animeHints';

const CATALOG_URL = '/apps/pictionary/anime-catalog.json';
const ANIME_TITLES_URL = '/anime-titles.json';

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

// What searching an anime by its name needs, and what tells two anime apart.
export type AnimeTitle = {
	// The MyAnimeList id, the key of an anime everywhere in the game.
	mal_id: number;
	// The main title, usually romaji ("Shingeki no Kyojin").
	title: string;
	// AniList's English title ("Attack on Titan"), or null.
	title_english: string | null;
	// Other titles in Latin script, shortest first ("AoT").
	synonyms: string[];
	type: AnimeType;
	year: number | null;
	// How many AniList users track the anime.
	popularity: number | null;
};

// One anime in the catalog, as the file holds it.
export type CatalogAnime = AnimeTitle & {
	episodes: number | null;
	status: AnimeStatus;
	season: AnimeSeasonName | null;
	// The cover picture's address.
	picture: string | null;
	// The cover's main colour, to show while the cover loads.
	color: string | null;
	// AniList's genres, in English ("Action").
	genres: string[];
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

const loadTitlesFile = async (): Promise<AnimeTitle[]> => {
	const response = await fetchFile(ANIME_TITLES_URL);

	return await response.json() as AnimeTitle[];
};

// The titles of the best-known anime, a small part of the catalog for a field someone fills in on their phone. The build
// makes the file from the catalog (src/app/anime-titles.json/route.ts), so it loads once, as the catalog does.
export const animeTitlesQuery = () => queryOptions({
	queryKey: ['pictionary', 'titles'],
	queryFn: loadTitlesFile,
	staleTime: 'static',
	gcTime: Infinity,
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
