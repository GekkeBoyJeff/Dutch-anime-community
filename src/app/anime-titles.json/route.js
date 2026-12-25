// The titles of the best-known anime, made during the build from Anime Pictionary's catalog: what "Favoriete anime" under
// "Jij" suggests from (animeTitlesQuery). The catalog itself holds every anime with its picture and genres, which is too
// much to load for one field on a phone; this is about a seventh of it. Whoever likes an anime that is not in it types
// its name. Made here, so it never falls behind the catalog.

import { readFile } from 'node:fs/promises';
import path from 'node:path';

import type { AnimeCatalog, AnimeTitle } from '@/modules/pictionary/data/animeCatalog';

// The site is a static export: the list is written once, during the build.
export const dynamic = 'force-static';

const CATALOG_FILE = path.join(process.cwd(), 'public', 'apps', 'pictionary', 'anime-catalog.json');
// How many anime the list holds, the best known first.
const TITLE_COUNT = 5000;
// How many other names each keeps. The shortest come first, so these are the abbreviations people type ("AoT").
const SYNONYM_COUNT = 3;

export const GET = async () => {
	const catalog = JSON.parse(await readFile(CATALOG_FILE, 'utf8')) as AnimeCatalog;
	const titles: AnimeTitle[] = catalog.data.slice(0, TITLE_COUNT).map((anime) => ({
		mal_id: anime.mal_id,
		title: anime.title,
		title_english: anime.title_english,
		synonyms: anime.synonyms.slice(0, SYNONYM_COUNT),
		type: anime.type,
		year: anime.year,
		popularity: anime.popularity,
	}));

	return Response.json(titles);
};
